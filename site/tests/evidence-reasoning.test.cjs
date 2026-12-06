"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),{reason}=require("../lib/evidence-reasoning");
const now=Date.parse("2026-12-03T20:00:00Z"),retrievedAt="2026-12-03T19:59:00Z";
const chart={schemaVersion:1,kind:"chart_observation",instrument:"BTC/USD",source:"KRAKEN",intervalMinutes:5,status:"observed",retrievedAt,window:{sampleCount:720,firstCandleOpenedAt:"2026-12-01T09:00:00Z",lastCandleClosedAt:"2026-12-03T19:55:00Z",missingContinuousSlots:0}};
test("chart brief describes sample but does not imply forecast or settlement",()=>{const r=reason(chart,now);assert.equal(r.status,"observed");assert.equal(r.facts.length,3);assert.equal(r.probability,null);assert.ok(r.gaps.some(x=>x.code==="SETTLEMENT"));});
test("future timestamps, unknown sources and schema fail closed",()=>{for(const x of [{...chart,retrievedAt:"2026-12-04T00:00:00Z"},{...chart,source:"made-up"},{...chart,schemaVersion:2},null])assert.equal(reason(x,now).status,"unavailable");});
test("SPY does not infer continuous missing slots",()=>{const r=reason({...chart,instrument:"SPY",source:"YAHOO_FINANCE"},now);assert.ok(r.gaps.some(x=>x.code==="SESSION_CALENDAR"));assert.equal(r.facts.length,2);});
test("sports empty list is observed but not complete, stale list is unavailable",()=>{const x={schemaVersion:1,kind:"sports_schedule",instrument:"NFL",source:"The Odds API",status:"observed",retrievedAt,mode:"cache",window:{sampleCount:0}};assert.equal(reason(x,now).status,"observed");assert.equal(reason(x,now+16*60000).status,"unavailable");});
test("screenshot extraction never becomes verified ticket terms",()=>{const r=reason({schemaVersion:1,kind:"ticket_extraction",source:"ResearchBets text parser",status:"unreviewed",retrievedAt,window:{sampleCount:6}},now);assert.equal(r.status,"unreviewed");assert.ok(r.gaps.some(x=>x.code==="REVIEW"));});
test("ticket context preserves unavailable legs and stale injuries",()=>{const r=reason({schemaVersion:1,kind:"ticket_context",legs:[{observations:[{kind:"sports_injury",status:"observed",source:"SportsDataIO",retrievedAt,observedAt:"2026-12-01T12:00:00Z"}]},{observations:[]}]},now);assert.equal(r.facts.length,1);assert.ok(r.gaps.some(x=>x.code==="STALE_INJURY"));assert.ok(r.gaps.some(x=>x.code==="SPORTS_HISTORY"));assert.equal(r.probability,null);});
test("utc evidence fails closed on permissive date parsing and malformed source keys",()=>{
 const malformed=["2026-11-31T19:00:00Z","2026-12-03 19:59:00 UTC","Thu, 03 Dec 2026 19:59:00 GMT (extra text)"];
 for(const t of malformed) {
  assert.equal(reason({...chart,retrievedAt:t},now).status,"unavailable");
  assert.equal(reason({...chart,window:{...chart.window,lastCandleClosedAt:t}},now).status,"unavailable");
 }
 for(const instrument of ["__proto__","constructor","toString"])assert.equal(reason({...chart,instrument},now).status,"unavailable");
 const verified=reason(chart,now);
 assert.equal(verified.facts[0].retrievedAt,"2026-12-03T19:59:00.000Z");
 assert.match(verified.facts[1].text,/2026-12-03T19:55:00\.000Z/);
});
test("injury observation cannot be newer than the retrieval that vouches for it",()=>{
 const r=reason({schemaVersion:1,kind:"ticket_context",legs:[{observations:[{kind:"sports_injury",status:"observed",source:"SportsDataIO",retrievedAt,observedAt:"2026-12-03T19:59:10Z"}]}]},now);
 assert.equal(r.status,"unavailable");
 assert.ok(r.gaps.some(x=>x.code==="SPORTS_INJURY"));
});
