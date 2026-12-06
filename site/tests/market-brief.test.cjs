"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {fromCandles}=require("../lib/market-brief");
const now=Date.parse("2026-12-03T19:00:20Z");
const iso=(value)=>new Date(value).toISOString();
function fixture(instrument="BTC/USD",interval=5,closed=now-20000){
 const source=instrument==="SPY"?"YAHOO_FINANCE":"KRAKEN",step=interval*60;
 const candles=Array.from({length:210},(_,i)=>({t:closed/1000-(210-i)*step,o:100+i,h:102+i,l:99+i,c:101+i,v:100}));
 const lastCandleClosedAt=iso(closed);
 return {symbol:instrument,source,interval,candles,lastCandleClosedAt,
   evidence:{schemaVersion:1,kind:"chart_observation",status:"observed",instrument,source,intervalMinutes:interval,
     retrievedAt:iso(closed+15000),window:{sampleCount:candles.length,firstCandleOpenedAt:iso(candles[0].t*1000),lastCandleClosedAt}}};
}
test("uses closed BTC and SPY bars from the requested scope, and reports observations not probabilities",()=>{
 for(const instrument of ["BTC/USD","SPY"]){for(const interval of [5,15]){
  const r=fromCandles(fixture(instrument,interval),{instrument,interval,now});
  assert.equal(r.status,"observed");
  assert.match(r.summary,/leans up.*Not a probability/);
  assert.match(r.momentum,/EMA 9 is above EMA 20/);
  assert.match(r.range,/prior 20-bar range/);
  assert.match(r.watch,/next completed candle/);
 }}
});
test("withholds mismatched, future, duplicate or misaligned source evidence",()=>{
 const cases=[
  x=>{x.evidence.instrument="SPY";},x=>{x.evidence.intervalMinutes=15;},x=>{x.evidence.source="YAHOO_FINANCE";},
  x=>{x.evidence.retrievedAt=iso(now+1);},x=>{x.candles[1].t=x.candles[0].t;},
  x=>{x.evidence.window.lastCandleClosedAt=iso(now);},x=>{x.candles.at(-1).h=90;},
 ];
 for(const edit of cases){const x=fixture();edit(x);assert.equal(fromCandles(x,{instrument:"BTC/USD",interval:5,now}).status,"unavailable");}
});
test("hides delayed market signals; labels closed SPY historical, not live",()=>{
 const btc=fixture(),spy=fixture("SPY");
 const delayed=fromCandles(btc,{instrument:"BTC/USD",interval:5,now:now+360000});
 assert.equal(delayed.status,"delayed");assert.equal(delayed.summary,undefined);
 const closed=fromCandles(spy,{instrument:"SPY",interval:5,now:Date.parse("2026-12-05T19:00:00Z")});
 assert.equal(closed.status,"last-session");
 assert.match(closed.warnings[0],/Scheduled exchange hours/);
 assert.equal(fromCandles(spy,{instrument:"SPY",interval:5,now:now+7*86400000}).status,"delayed");
});
