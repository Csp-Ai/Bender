"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.join(__dirname,"..");
const read=name=>fs.readFileSync(path.join(root,name),"utf8");
test("root is a neutral dashboard with three peer destinations and no market engine or forced sports redirect",()=>{
 const h=read("index.html");
 for(const route of ["/markets.html?market=BTC","/markets.html?market=SPY","/research-bets"])assert.ok(h.includes('href="'+route+'"'));
 assert.doesNotMatch(h,/\/research-bets\/ingest|\/app\.js|\/polymarket\.js|<meta[^>]+refresh/i);
 assert.doesNotMatch(read("home.js"),/fetch\(|\/research-bets/);
 const redirected=[];vm.runInNewContext(read("home.js"),{location:{hash:"",replace:x=>redirected.push(x)}});assert.deepEqual(redirected,[]);
 vm.runInNewContext(read("home.js"),{location:{hash:"#history",replace:x=>redirected.push(x)}});assert.deepEqual(redirected,["/markets.html#history"]);
});
test("market route selects only supported market values before chart engine initializes",()=>{
 const h=read("markets.html");assert.ok(h.indexOf("/market-entry.js")<h.indexOf("/app.js"));assert.ok(h.includes('href="/"'));
 for(const [query,want] of [["?market=SPY","SPY"],["?market=BTC","BTC/USD"],["?market=OTHER","BTC/USD"],["","BTC/USD"]]){
 const pair={value:"BTC/USD",addEventListener(){}};
 vm.runInNewContext(read("market-entry.js"),{URLSearchParams,location:{search:query,hash:""},document:{getElementById:()=>pair,querySelectorAll:()=>[]}});assert.equal(pair.value,want);
 }
});

test("one Bender shell and the same peer workspace tabs on every parent surface",()=>{
 const expected=[["/","Home"],["/markets.html?market=BTC","BTC"],["/markets.html?market=SPY","SPY"],["/research-bets","Sports"]];
 for(const route of ["index.html","markets.html","intelligence.html"]){
  const h=read(route);
  const header=h.match(/<header class="bender-shell">[\s\S]*?<\/header>/g);
  assert.equal(header?.length,1,route);
  assert.ok(h.indexOf(header[0])<h.indexOf("<main"),route);
  assert.match(header[0],/CHRIS × OMAR/);
  const nav=header[0].match(/<nav[\s\S]*?<\/nav>/)[0];
  const links=[...nav.matchAll(/<a href="([^"]+)"[^>]*>([^<]+)<\/a>/g)].map(([,href,label])=>[href,label]);
  assert.deepEqual(links,expected,route);
  assert.match(h,/href="\/bender-shell\.css\?v=1"/);
 }
 assert.match(read("bender-shell.css"),/white-space: nowrap/);
 assert.match(read("bender-shell.css"),/min-height: 44px/);
});
