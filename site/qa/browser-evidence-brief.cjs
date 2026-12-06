"use strict";
const assert=require("node:assert/strict");
const {readFile}=require("node:fs/promises");
const {join}=require("node:path");
const {chromium}=require("playwright");
const root=join(__dirname,".."),host="http://bender.test";
async function main(){
const now=Date.parse("2026-12-03T19:00:20Z");
const iso=ms=>new Date(ms).toISOString();
const browser=await chromium.launch({headless:true,args:["--no-sandbox"],executablePath:process.env.BENDER_QA_CHROMIUM || undefined});
try{
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 page.setDefaultTimeout(9000);
 await page.clock.setFixedTime(new Date(now));
 let api=0, lag=0, wrong=false, issues=[];
 page.on("pageerror",e=>issues.push(e.message));
 await page.route("**/*",async r=>{
  const u=new URL(r.request().url());
  if(u.origin!==host)return r.abort();
  if(u.pathname==="/api/candles"){
    api++;
    const instrument=wrong?"BTC/USD":u.searchParams.get("symbol"),interval=Number(u.searchParams.get("interval")),source=instrument==="SPY"?"YAHOO_FINANCE":"KRAKEN";
    const t=(now-20000-lag)/1000, step=interval*60,lastCandleClosedAt=iso(t*1000);
    const candles=Array.from({length:210},(_,i)=>({t:t-(210-i)*step,o:100+i,h:102+i,l:99+i,c:101+i,v:100}));
    return r.fulfill({json:{symbol:instrument,source,interval,lastCandleClosedAt,candles,
      evidence:{kind:"chart_observation",schemaVersion:1,instrument,source,intervalMinutes:interval,status:"observed",retrievedAt:iso(now-5000),
        window:{sampleCount:210,firstCandleOpenedAt:iso(candles[0].t*1000),lastCandleClosedAt}}}});
  }
  if(u.pathname.startsWith("/research-bets/api/")){
   api++;return r.fulfill({status:503,json:{error:"unavailable"}});
  }
  const contentType=u.pathname.endsWith(".js")?"text/javascript":u.pathname.endsWith(".css")?"text/css":"text/html";
  const body=await readFile(join(root,u.pathname)).catch(()=>null);
  return body?r.fulfill({contentType,body}):r.fulfill({status:404,body:"Not found"});
 });
 await page.goto(host+"/intelligence.html");
 assert.equal(api,0);
 const submit=page.getByRole("button",{name:"Check evidence"});
 await submit.click();
 await page.getByText(/chart read leans up/).waitFor();
 await page.getByText(/BTC\/USD 5m: 210 completed candles/).waitFor();
 assert.equal(api,1);
 await page.locator("#brief-market").selectOption("SPY");
 await page.locator("#brief-interval").selectOption("15");
 await submit.click();
 await page.getByText(/SPY 15m: 210 completed candles/).waitFor();
 await page.getByText(/prior 20-bar range/).waitFor();
 assert.equal(api,2);
 wrong=true;await submit.click();
 await page.getByText("Evidence unavailable",{exact:true}).waitFor();
 assert.equal(await page.getByText(/completed candles from|Market structure/).count(),0);
 wrong=false;
 lag=2700000; await submit.click();
 await page.getByText(/directional read is hidden/).waitFor();
 assert.equal(await page.getByText(/chart read leans up/).count(),0);
 await page.locator("#brief-market").selectOption("sports");
 await submit.click();
 await page.getByText("Evidence unavailable",{exact:true}).waitFor();
 assert.equal(await page.getByText("Market structure",{exact:true}).count(),0);
 assert.equal(api,5);
 assert.deepEqual(issues,[]);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 console.log("PASS mobile Evidence Brief: idle/no fetch, BTC 5m, SPY 15m, mismatched evidence rejected, delayed data suppression, sports unavailable, no overflow or script errors");
}finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
