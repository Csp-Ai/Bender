"use strict";
// Match one server evidence envelope to the exact browser selection before use.
(function(root,factory){
  const api=factory();
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  if(root)root.BenderChartResponse=api;
})(typeof window!=="undefined"?window:null,function(){
  const sources={"BTC/USD":["KRAKEN"],SPY:["YAHOO_FINANCE","ALPACA_IEX"]};
  const utc=ms=>new Date(ms).toISOString();
  function match(data,{instrument,interval,now=Date.now()}={}){
    if(!Object.hasOwn(sources,instrument)||![5,15].includes(interval)||!Number.isFinite(now))return null;
    const e=data?.evidence,w=e?.window,rows=data?.candles,retrieved=Date.parse(e?.retrievedAt);
    if(e?.schemaVersion!==1||e.kind!=="chart_observation"||e.status!=="observed"||
      data.symbol!==instrument||e.instrument!==instrument||data.interval!==interval||e.intervalMinutes!==interval||
      e.source!==data.source||!sources[instrument].includes(e.source)||!Number.isFinite(retrieved)||retrieved>now||
      e.retrievedAt!==utc(retrieved)||(data.observedAt!==undefined&&data.observedAt!==e.retrievedAt)||
      !Array.isArray(rows)||rows.length<210||rows.length>720||w?.sampleCount!==rows.length)return null;
    const step=interval*60;
    let previous=0;
    for(const row of rows){
      if(!row||!Number.isSafeInteger(row.t)||row.t<=previous||(row.t+step)*1000>retrieved||
        ![row.o,row.h,row.l,row.c,row.v].every(Number.isFinite)||row.o<=0||row.l<=0||row.c<=0||
        row.h<Math.max(row.o,row.c,row.l)||row.l>Math.min(row.o,row.c)||row.v<0)return null;
      previous=row.t;
    }
    const last=rows.at(-1),closedAt=utc((last.t+step)*1000);
    if(w.firstCandleOpenedAt!==utc(rows[0].t*1000)||w.lastCandleClosedAt!==closedAt||data.lastCandleClosedAt!==closedAt)return null;
    return {evidence:e,rows,closedAt,last};
  }
  return {match};
});
