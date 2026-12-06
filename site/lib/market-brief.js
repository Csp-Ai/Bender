"use strict";

// Project public chart evidence into a brief using the chart's existing rules.
(function(root,factory){
  if(typeof module!=="undefined"&&module.exports)module.exports=factory(require("./market-analysis"),require("./candle-time"));
  else if(root)root.BenderMarketBrief=factory(root.BenderMarketAnalysis,root.BenderCandleTime);
})(typeof window!=="undefined"?window:null,function(market,time){
  const sources={"BTC/USD":["KRAKEN"],SPY:["YAHOO_FINANCE","ALPACA_IEX"]};
  const utc=ms=>new Date(ms).toISOString();
  const signed=(n,plus,minus,neutral)=>n>0?plus:n<0?minus:neutral;
  const dollars=n=>"$"+n.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
  const unavailable=message=>({status:"unavailable",message});
  const missing="The chart evidence does not match a valid completed-candle sample.";
  function fromCandles(data,{instrument,interval,now=Date.now()}={}){
    if(!Object.hasOwn(sources,instrument)||![5,15].includes(interval)||!Number.isFinite(now))return unavailable(missing);
    const e=data?.evidence,w=e?.window,rows=data?.candles,retrieved=Date.parse(e?.retrievedAt);
    if(e?.schemaVersion!==1||e.kind!=="chart_observation"||e.status!=="observed"||
      data.symbol!==instrument||e.instrument!==instrument||data.interval!==interval||e.intervalMinutes!==interval||
      e.source!==data.source||!sources[instrument].includes(e.source)||!Number.isFinite(retrieved)||retrieved>now||
      e.retrievedAt!==utc(retrieved)||!Array.isArray(rows)||rows.length<210||rows.length>720||w?.sampleCount!==rows.length)return unavailable(missing);
    const step=interval*60;
    let previous=0;
    for(const row of rows){
      if(!row||!Number.isSafeInteger(row.t)||row.t<=previous||(row.t+step)*1000>retrieved||
        ![row.o,row.h,row.l,row.c,row.v].every(Number.isFinite)||row.o<=0||row.l<=0||row.c<=0||
        row.h<Math.max(row.o,row.c,row.l)||row.l>Math.min(row.o,row.c)||row.v<0)return unavailable(missing);
      previous=row.t;
    }
    const last=rows.at(-1),closedAt=utc((last.t+step)*1000);
    if(w.firstCandleOpenedAt!==utc(rows[0].t*1000)||w.lastCandleClosedAt!==closedAt||data.lastCandleClosedAt!==closedAt)return unavailable(missing);
    const freshness=time.assess(last.t,interval,now,instrument==="SPY");
    if(!["FRESH","MARKET_CLOSED"].includes(freshness.status)||now-Date.parse(closedAt)>5*86400000)return {status:"delayed",message:"Completed candles are delayed. The directional read is hidden until fresh evidence arrives."};
    const a=market.analyze(rows);
    const rangePercent=100*(a.resistance-a.support)/last.c;
    if(!Number.isFinite(rangePercent))return unavailable(missing);
    const counts=[a.votes.filter(v=>v.dir>0),a.votes.filter(v=>v.dir<0),a.votes.filter(v=>v.dir===0)];
    const trend=a.bias==="BULLISH"?"leans up":a.bias==="BEARISH"?"leans down":"is mixed";
    const outside=signed(last.c>a.resistance?1:last.c<a.support?-1:0,"above","below","inside");
    const momentum=signed(a.votes[4].dir,"positive","negative","flat");
    const warnings=[];
    if(rows.slice(-20).some(x=>x.v===0))warnings.push("Zero-volume bars can distort the indicators.");
    if(instrument==="BTC/USD"&&rows.slice(-210).some((r,i,a)=>i&&r.t-a[i-1].t!==step))warnings.push("Gaps in the recent BTC sample can distort the indicators.");
    if(instrument==="SPY")warnings.push("SPY can be delayed. Holiday and early-close calendar coverage is not verified.");
    return {
      status:freshness.status==="MARKET_CLOSED"?"last-session":"observed",closedAt,source:e.source,
      summary:"The eight-rule chart read "+trend+". "+counts[0].length+" up, "+counts[1].length+" down, "+counts[2].length+" neutral. Not a probability.",
      momentum:"MACD momentum is "+momentum+". EMA 9 is "+signed(a.votes[0].dir,"above","below","even with")+" EMA 20.",
      range:"The close is "+outside+" the prior 20-bar range of "+dollars(a.support)+" to "+dollars(a.resistance)+" ("+rangePercent.toFixed(2)+"% of the close).",
      opposing:counts[0].length&&counts[1].length?"Up: "+counts[0].map(v=>v.name).join(", ")+". Down: "+counts[1].map(v=>v.name).join(", ")+".":"The directional rules do not disagree in this sample; neutral rules are not confirmation.",
      watch:"On the next completed candle, check whether momentum and the short-term EMA agree, and whether the close holds relative to the reported range.",
      warnings,
    };
  }
  return {fromCandles};
});
