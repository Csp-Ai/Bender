"use strict";

// Read-only, deterministic chart calculations. Callers provide completed,
// validated candles in chronological order and own all freshness and demo UI.
(function(root,factory){
  if(typeof module!=="undefined"&&module.exports)module.exports=factory(require("./ema"));
  else if(root)root.BenderMarketAnalysis=factory(root.BenderEma);
})(typeof window!=="undefined"?window:null,function(ema){
  if(!ema||typeof ema.series!=="function")throw new Error("LFGI moving-average calculations did not load");
  const emaSeries=(values,span)=>ema.series(values,span);
  function rsi14(values) {
    let gain=0, loss=0;
    for(let i=1;i<=14;i++){const d=values[i]-values[i-1];gain+=Math.max(d,0);loss+=Math.max(-d,0);}
    gain/=14; loss/=14;
    for(let i=15;i<values.length;i++){const d=values[i]-values[i-1];gain=(gain*13+Math.max(d,0))/14;loss=(loss*13+Math.max(-d,0))/14;}
    if(gain===0&&loss===0)return 50;
    if(loss===0)return 100;
    return 100-100/(1+gain/loss);
  }
  function analyze(rows) {
    if (!Array.isArray(rows)||rows.length<210) throw new Error("At least 210 completed candles are required");
    const c=rows.map(x=>x.c);
    const e9=emaSeries(c,9),e20=emaSeries(c,20),e50=emaSeries(c,50),e200=emaSeries(c,200);
    const e12=emaSeries(c,12),e26=emaSeries(c,26);
    const macd=c.map((_,i)=>e12[i]-e26[i]);
    const macdSignal=emaSeries(macd,9);
    const n=c.length-1, last=rows[n], prev=rows[n-1];
    let numerator=0,denominator=0,volSum=0;
    for(let i=n-49;i<=n;i++){const r=rows[i];numerator+=((r.h+r.l+r.c)/3)*r.v;denominator+=r.v;}
    const vwap=denominator>0?numerator/denominator:NaN;
    for(let i=n-19;i<=n;i++)volSum+=rows[i].v;
    const volumeAvg=volSum/20;
    const volumeRatio=volumeAvg>0 ? last.v/volumeAvg : 0;
    const prior=rows.slice(n-20,n);
    const resistance=Math.max(...prior.map(x=>x.h)),support=Math.min(...prior.map(x=>x.l));
    const rsi=rsi14(c);
    const compare=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)?Math.sign(a-b):0;
    const votes=[];
    const vote=(name,dir,why)=>votes.push({name,dir,why});
    vote("Short-term trend",compare(e9[n],e20[n]),"EMA 9 vs EMA 20");
    vote("Intermediate trend",compare(last.c,e50[n]),"Price vs EMA 50");
    vote("Long-term structure",compare(e50[n],e200[n]),"EMA 50 vs EMA 200");
    vote("Volume-weighted price",compare(last.c,vwap),"Price vs rolling 50-bar VWAP");
    vote("MACD momentum",compare(macd[n]-macdSignal[n],0),"Histogram " + (macd[n]-macdSignal[n]).toFixed(3));
    vote("RSI context",rsi>=55&&rsi<=75?1:rsi>=25&&rsi<=45?-1:0,"RSI(14) " + rsi.toFixed(1) + " · extreme readings neutralized");
    vote("Range breakout",last.c>resistance?1:last.c<support?-1:0,"Prior 20-bar high/low");
    vote("Volume confirmation",volumeRatio>=1.2?compare(last.c,prev.c):0,"Volume " + volumeRatio.toFixed(2) + "× 20-bar avg");
    const score=votes.reduce((n,v)=>n+v.dir,0);
    const bias=score>=4?"BULLISH":score<=-4?"BEARISH":"NEUTRAL";
    return {score,bias,votes,support,resistance,rsi,e9,e20,e50,e200,last};
  }
  return Object.freeze({analyze});
});
