"use strict";
const {chromium}=require("playwright");
const http=require("node:http"),fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {chartEvidence}=require("../lib/chart-evidence");
const root=path.join(__dirname,".."),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const httpd=http.createServer((q,r)=>{const p=path.resolve(root,"."+(q.url.split("?")[0]==="/"?"/index.html":q.url.split("?")[0]));try{r.writeHead(200,{"Content-Type":p.endsWith(".js")?"text/javascript":p.endsWith(".css")?"text/css":"text/html"});r.end(fs.readFileSync(p))}catch{r.writeHead(404);r.end("missing")}});
function bars(interval,symbol){
 const ms=interval*60000,base=Math.floor(Date.now()/ms)*ms,source=symbol==="SPY"?"YAHOO_FINANCE":"KRAKEN",observedAt=new Date().toISOString();
 const candles=Array.from({length:720},(_,i)=>{const c=(symbol==="SPY"?650:56000)+i*.04+Math.sin(i/8)*2;return {t:(base-(720-i)*ms)/1000,o:c-.4,h:c+2,l:c-2,c,v:24+i%8}});
 return {symbol,interval,source,observedAt,candles,lastCandleClosedAt:new Date(base).toISOString(),
  evidence:chartEvidence({symbol,interval,source,bars:candles,retrievedAt:observedAt})};
}
function market(min){const ms=min*60000,start=Math.floor(Date.now()/ms)*ms;return {available:true,checkedAt:new Date().toISOString(),market:{id:"m"+min,slug:"btc-updown-"+min+"m-test",startsAt:new Date(start).toISOString(),endsAt:new Date(start+ms).toISOString(),target:56001,indexSymbol:"BRTI",marketType:"ASSET_PRICE_MARKET_TYPE_UP_DOWN"}}}
const send=(route,body,status=200)=>route.fulfill({status,contentType:"application/json",body:JSON.stringify(body)});
async function main(){await new Promise(r=>httpd.listen(0,"127.0.0.1",r));const origin="http://127.0.0.1:"+httpd.address().port;const browser=await chromium.launch({headless:true,args:["--no-sandbox"],executablePath:process.env.BENDER_QA_CHROMIUM || undefined});const results=[];
async function scenario(name,mode,fn){const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true});const page=await ctx.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));const config={mode,broken:false,noMarket:false,wrongSymbol:false};
await page.route("**/api/**",async route=>{const u=new URL(route.request().url()),p=u.pathname,min=Number(u.searchParams.get("interval")||5),symbol=u.searchParams.get("symbol")||"BTC/USD";if(p==="/api/candles"){if(min===15)await sleep(80);return send(route,config.broken?{error:"offline"}:bars(min,config.wrongSymbol?"BTC/USD":symbol),config.broken?502:200)}
if(p==="/api/contract")return send(route,config.noMarket?{available:false,market:null}:market(min));
if(p==="/api/quotes"){const slug=u.searchParams.get("slug"),stale=config.mode==="stale",invalid=config.mode==="invalid",missing=config.mode==="missing";return send(route,{slug,source:"Polymarket US",timestampSemantics:"server_retrieval",available:!missing,state:missing?"AWAITING_QUOTE":"QUOTE_AVAILABLE",checkedAt:new Date(Date.now()-(stale?90000:0)).toISOString(),quotes:missing?null:{source:"best_bid_offer",upAsk:invalid?1.4:.57,downAsk:invalid?-.4:.44}})}
if(p==="/api/spot")return send(route,{available:true,price:56002,source:"Kraken",sampledAt:new Date().toISOString()});
if(p==="/api/reference")return send(route,{available:false});
return send(route,{},404)});
try{await page.goto(origin+"/markets.html",{waitUntil:"domcontentloaded"});await page.waitForFunction(()=>document.querySelector("#chart-interval")?.textContent==="5m"&&document.querySelector("#poly-message")?.hidden===true,{timeout:8000});await fn(page,config);assert.deepEqual(errors,[]);results.push({name,result:"PASS"})}catch(e){results.push({name,result:"FAIL",error:String(e.stack||e).slice(0,500),errors})}await ctx.close()}
await scenario("no quotes means unavailable","missing",async p=>{await p.waitForTimeout(100);assert.equal(await p.locator("#poly-up").textContent(),"Unavailable");assert.equal(await p.locator("#poly-down").textContent(),"Unavailable");assert.match(await p.locator("#poly-target").textContent(),/\$/)});
await scenario("stale quotes withheld","stale",async p=>{await p.waitForTimeout(100);assert.equal(await p.locator("#poly-up").textContent(),"Unavailable")});
await scenario("invalid prices withheld","invalid",async p=>{await p.waitForTimeout(100);assert.equal(await p.locator("#poly-up").textContent(),"Unavailable");assert.equal(await p.locator("#poly-down").textContent(),"Unavailable")});
await scenario("20 rapid interval toggles settle on 5m","valid",async p=>{for(let i=0;i<20;i++)await p.locator('.timeframe-button[data-interval="'+(i%2?"5":"15")+'"]').click({force:true});await p.waitForFunction(()=>document.querySelector("#chart-interval")?.textContent==="5m"&&document.querySelector("#poly-window")?.textContent==="5 MIN"&&document.querySelector("#poly-up")?.textContent==="57¢",undefined,{timeout:10000});assert.equal(await p.locator("#poly-up").textContent(),"57¢")});
await scenario("chart outage hides signal and later recovers","valid",async(p,c)=>{c.broken=true;await p.locator('.timeframe-button[data-interval="15"]').click();await p.waitForFunction(()=>document.querySelector("#error")?.hidden===false,{timeout:6000});assert.equal(await p.locator("#score").textContent(),"-");c.broken=false;await p.locator('.timeframe-button[data-interval="5"]').click();await p.waitForFunction(()=>document.querySelector("#error")?.hidden===true,{timeout:6000})});
await scenario("same-market refresh failure clears every old chart read","valid",async(p,c)=>{
 await p.waitForFunction(()=>document.querySelectorAll("#votes .factor").length===8);
 c.broken=true;await p.locator("#refresh").click();
 await p.waitForFunction(()=>document.querySelector("#quick-status")?.textContent==="FEED UNAVAILABLE");
 assert.equal(await p.locator("#votes .factor").count(),0);
 assert.equal(await p.locator("#support").textContent(),"-");
 assert.equal(await p.locator("#resistance").textContent(),"-");
 assert.equal(await p.locator("#rsi").textContent(),"-");
 assert.equal(await p.locator("#chart").evaluate(canvas=>canvas.getContext("2d").getImageData(0,0,canvas.width,canvas.height).data.some(x=>x!==0)),false);
});
await scenario("BTC evidence cannot render as SPY","valid",async(p,c)=>{
 await p.waitForFunction(()=>document.querySelectorAll("#votes .factor").length===8);
 c.wrongSymbol=true;await p.locator("#pair").selectOption("SPY");
 await p.waitForFunction(()=>document.querySelector("#quick-status")?.textContent==="FEED UNAVAILABLE");
 assert.equal(await p.locator("#votes .factor").count(),0);
 assert.equal(await p.locator("#price").textContent(),"-");
 assert.match(await p.locator("#error").textContent(),/did not match/);
});
await scenario("contract unavailable does not invent target","valid",async(p,c)=>{c.noMarket=true;await p.locator('.timeframe-button[data-interval="15"]').click();await p.waitForFunction(()=>document.querySelector("#poly-message")?.hidden===false,{timeout:7000});assert.equal(await p.locator("#poly-fields").isVisible(),false)});
await scenario("history persists and never claims a trade","valid",async p=>{await p.waitForFunction(()=>document.querySelector("#history-count").textContent.startsWith("1"),{timeout:6000});await p.reload({waitUntil:"domcontentloaded"});assert.match(await p.locator("#history-count").textContent(),/1 recorded/);assert.match(await p.locator("#history").textContent(),/not a trade journal/)});
await browser.close();httpd.close();console.log(JSON.stringify({pass:results.filter(x=>x.result==="PASS").length,fail:results.filter(x=>x.result==="FAIL").length,results}));if(results.some(x=>x.result==="FAIL"))process.exit(1)}
main().catch(e=>{console.error(e);httpd.close();process.exit(1)});
