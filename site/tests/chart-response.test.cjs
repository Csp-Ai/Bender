"use strict";
const assert=require("node:assert/strict"),test=require("node:test");
const { match }=require("../lib/chart-response");
const { chartEvidence }=require("../lib/chart-evidence");
const now=Date.parse("2026-12-06T04:01:00Z"),iso=ms=>new Date(ms).toISOString();
const selection={instrument:"BTC/USD",interval:5,now};
function sample(){
 const candles=Array.from({length:230},(_,i)=>({t:(Date.parse("2026-12-06T04:00:00Z")-(230-i)*300000)/1000,o:100,h:102,l:99,c:101,v:1}));
 const symbol="BTC/USD",interval=5,source="KRAKEN",observedAt=iso(now-1000);
 return {symbol,interval,source,observedAt,candles,lastCandleClosedAt:iso((candles.at(-1).t+300)*1000),
 evidence:chartEvidence({symbol,interval,source,bars:candles,retrievedAt:observedAt})};
}
test("chart response matches exact instrument, interval, provider and evidence window",()=>{
 const data=sample();assert.ok(match(data,selection));
 assert.equal(match(data,{...selection,instrument:"SPY"}),null);
 assert.equal(match(data,{...selection,interval:15}),null);
 for(const patch of [
  {source:"YAHOO_FINANCE"},{symbol:"SPY"},{interval:15},{lastCandleClosedAt:iso(now)},
  {evidence:null},{evidence:{...data.evidence,instrument:"SPY"}},
  {evidence:{...data.evidence,window:{...data.evidence.window,sampleCount:231}}},
  {candles:[...data.candles.slice(0,-1),{...data.candles.at(-1),c:0}]},
  {observedAt:iso(now)}
 ])assert.equal(match({...data,...patch},selection),null);
});
