"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {chartEvidence}=require("../lib/chart-evidence");
const sample=(symbol="BTC/USD",source="KRAKEN",times=[1700000100,1700000400,1700001000])=>({symbol,source,interval:5,bars:times.map(t=>({t})),retrievedAt:new Date(1700002000*1000).toISOString()});
test("BTC sample identifies a missing continuous slot, not archive completeness",()=>{const x=chartEvidence(sample());assert.equal(x.window.sampleCount,3);assert.equal(x.window.missingContinuousSlots,1);assert.equal(x.window.completeness,"not_verified");assert.equal(x.limitations.settlementReference,false);assert.equal(x.limitations.verifiedOutcomes,false);});
test("SPY session gaps are not missing continuous slots",()=>{const x=chartEvidence(sample("SPY","YAHOO_FINANCE"));assert.equal(x.window.nonAdjacentPairs,1);assert.equal(x.window.missingContinuousSlots,null);assert.equal(x.limitations.sessionCalendarVerified,false);});
test("duplicate, unordered, future and unknown source observations fail closed",()=>{for(const t of [[1700000100,1700000100],[1700000400,1700000100],[1700003000]])assert.throws(()=>chartEvidence(sample("BTC/USD","KRAKEN",t)));assert.throws(()=>chartEvidence(sample("BTC/USD","ALPACA_IEX")));});
test("non-grid gaps do not yield a fabricated missing slot count",()=>{const x=chartEvidence(sample("BTC/USD","KRAKEN",[1700000100,1700000410]));assert.equal(x.window.unalignedPairs,1);assert.equal(x.window.missingContinuousSlots,null);});
