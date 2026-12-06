"use strict";
(function(root,factory){const api=factory();if(typeof module!=="undefined"&&module.exports)module.exports=api;if(root)root.BenderEvidenceReasoning=api;})(typeof window!=="undefined"?window:null,function(){
 const sources={"BTC/USD":["KRAKEN"],SPY:["YAHOO_FINANCE","ALPACA_IEX"]};
 const sports=["NFL","NBA","NHL","MLB","UFC"];
 const count=n=>Number.isSafeInteger(n)&&n>=0;
 // Accept only explicit UTC timestamps and round-trip the calendar date.
 // Date.parse alone accepts ambiguous and annotated strings, which must not
 // be rendered or forwarded as part of an evidence brief.
 const utc=(s,now)=>{
  if(typeof s!=="string"||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(s))return null;
  const ms=Date.parse(s);
  if(!Number.isFinite(ms)||ms>now)return null;
  const iso=new Date(ms).toISOString();
  const normalized=s.replace(/(?:\.(\d{1,3}))?Z$/,(_,fraction)=>"."+String(fraction||"").padEnd(3,"0")+"Z");
  return iso===normalized?iso:null;
 };
 const gap=(code,text)=>({code,text});
 const missing=()=>({status:"unavailable",facts:[],gaps:[gap("NO_VALID_EVIDENCE","No valid observation is available. Refresh or check the source.")],method:"deterministic-v1",probability:null});
 function reason(e,now=Date.now()){
  if(!e||e.schemaVersion!==1||!Number.isFinite(now))return missing();
  const retrieved=utc(e.retrievedAt,now);
  const result={status:"observed",facts:[],gaps:[],method:"deterministic-v1",probability:null};
  const fact=(text,source,retrievedAt)=>result.facts.push({text,source,retrievedAt});
  const add=(code,text)=>result.gaps.push(gap(code,text));
  if(e.kind==="chart_observation"){
   const w=e.window;
   const opened=retrieved&&utc(w?.firstCandleOpenedAt,Date.parse(retrieved));
   const closed=retrieved&&utc(w?.lastCandleClosedAt,Date.parse(retrieved));
   if(e.status!=="observed"||!Object.hasOwn(sources,e.instrument)||!sources[e.instrument].includes(e.source)||![5,15].includes(e.intervalMinutes)||!opened||!closed||!count(w.sampleCount)||!w.sampleCount||closed<=opened)return missing();
   fact(e.instrument+" "+e.intervalMinutes+"m: "+w.sampleCount+" completed candles from "+e.source+".",e.source,retrieved);
   fact("Last candle closed "+closed+".",e.source,retrieved);
   if(e.instrument==="BTC/USD"&&count(w.missingContinuousSlots))fact(w.missingContinuousSlots+" skipped continuous intervals within the returned sample.",e.source,retrieved);
   else if(e.instrument==="SPY")add("SESSION_CALENDAR","Exchange session completeness has not been verified. Overnight gaps are not missing data.");
   if(now-Date.parse(closed)>e.intervalMinutes*60000+35000)add("AGE","Last candle is older than one chart interval. Check market hours and chart freshness.");
   add("ARCHIVE","Upstream historical completeness is not established.");
   add("SETTLEMENT","Price candles do not establish official settlement prices or outcomes.");
   add("CALIBRATION","No calibrated forecast or verified execution edge.");
  }else if(e.kind==="sports_schedule"){
   if(e.status!=="observed"||!sports.includes(e.instrument)||e.source!=="The Odds API"||!retrieved||!count(e.window?.sampleCount)||!["live","cache"].includes(e.mode))return missing();
   if(now-Date.parse(retrieved)>900000)return missing();
   fact(e.instrument+": "+e.window.sampleCount+" provider-listed events for the requested local day ("+e.mode+").",e.source,retrieved);
   add("SCHEDULE_ONLY","Schedule listings do not establish live scores, player availability, market prices or outcomes.");
   add("COVERAGE","A zero or limited listing does not establish the complete slate.");
  }else if(e.kind==="ticket_extraction"){
   if(e.status!=="unreviewed"||e.source!=="ResearchBets text parser"||!retrieved||!count(e.window?.sampleCount))return missing();
   result.status="unreviewed";fact(e.window.sampleCount+" candidate selections extracted from user-supplied text.",e.source,retrieved);
   add("REVIEW","Compare selections with the original. Parser output is not user confirmation or verified market terms.");
  }else if(e.kind==="ticket_context"){
   if(!Array.isArray(e.legs)||e.legs.length>30||!e.legs.length)return missing();
   const counts={sports_event:0,sports_injury:0,sports_history:0};let stale=0;
   for(const leg of e.legs){for(const kind of Object.keys(counts)){
    const o=Array.isArray(leg?.observations)?leg.observations.find(x=>x?.kind===kind):null;
    const source=kind==="sports_event"?"The Odds API":"SportsDataIO";
    const found=utc(o?.retrievedAt,now);
    if(o?.status==="observed"&&o.source===source&&found){
      if(kind==="sports_history"&&(!count(o.window?.sampleCount)||!o.window.sampleCount))continue;
      const observed=kind==="sports_injury"?utc(o.observedAt,Date.parse(found)):null;
      if(kind==="sports_injury"&&!observed)continue;
      counts[kind]++;if(observed&&now-Date.parse(observed)>86400000)stale++;
    }
   }}
   for(const [kind,n] of Object.entries(counts)){const label={sports_event:"candidate event match",sports_injury:"injury report",sports_history:"historical stat sample"}[kind];if(n)fact(n+" of "+e.legs.length+" selections have a "+label+".",kind==="sports_event"?"The Odds API":"SportsDataIO",null);if(n<e.legs.length)add(kind.toUpperCase(),"Missing "+label+" for "+(e.legs.length-n)+" selections.");}
   if(stale)add("STALE_INJURY",stale+" injury reports are older than 24 hours.");
   if(!result.facts.length)result.status="unavailable";
   add("TERMS","Context does not verify ticket terms, confirmation, outcomes or probabilities.");
  }else return missing();
  return result;
 }
 return {reason};
});
