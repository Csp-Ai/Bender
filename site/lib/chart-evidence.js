"use strict";
// Evidence about the returned sample, never an assertion of source completeness.
const SOURCES={ "BTC/USD":new Set(["KRAKEN"]),SPY:new Set(["YAHOO_FINANCE","ALPACA_IEX"]) };
function chartEvidence({symbol,interval,source,bars,retrievedAt}){
  if(!SOURCES[symbol]?.has(source)||![5,15].includes(interval))throw new Error("Unrecognized chart evidence source");
  const retrieved=Date.parse(retrievedAt),step=interval*60;
  if(!Number.isFinite(retrieved)||!Array.isArray(bars)||!bars.length)throw new Error("Missing chart evidence");
  let gapCount=0,missing=0,unaligned=0;
  for(let i=0;i<bars.length;i++){
    const t=bars[i].t;
    if(!Number.isSafeInteger(t)||t<=0||(t+step)*1000>retrieved)throw new Error("Invalid completed candle timestamp");
    if(i){const delta=t-bars[i-1].t;
      if(delta<=0)throw new Error("Candle timestamps are out of order");
      if(delta!==step){gapCount++;if(delta%step!==0)unaligned++;else missing+=delta/step-1;}
    }
  }
  return {schemaVersion:1,kind:"chart_observation",instrument:symbol,intervalMinutes:interval,
    source,scope:symbol==="BTC/USD"?"exchange_spot":"equity_chart",status:"observed",
    retrievedAt:new Date(retrieved).toISOString(),
    window:{firstCandleOpenedAt:new Date(bars[0].t*1000).toISOString(),
      lastCandleClosedAt:new Date((bars.at(-1).t+step)*1000).toISOString(),sampleCount:bars.length,
      nonAdjacentPairs:gapCount,unalignedPairs:unaligned,
      missingContinuousSlots:symbol==="BTC/USD"&&unaligned===0?missing:null,
      completeness:"not_verified"},
    limitations:{settlementReference:false,executableQuotes:false,verifiedOutcomes:false,
      sessionCalendarVerified:false,delayedDataPossible:symbol==="SPY",
      note:symbol==="SPY"?"Non-adjacent bars can be normal session breaks; no missing-session count is inferred.":"Continuous-slot count describes returned timestamps, not upstream archive completeness."}};
}
module.exports={chartEvidence};
