"use strict";
(function(root,factory){
  const api=factory();
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  if(root)root.BenderCandleTime=api;
})(typeof window!=="undefined"?window:null,function(){
  const MINUTE=60000;
  const GRACE_MS=35000;
  // Published NYSE family cash-equity calendar, including Arca core sessions.
  // Source: https://www.nyse.com/trade/hours-calendars (2026–2028).
  // Scheduled hours only, not a live exchange halt or extraordinary closure feed.
  const holidays=new Set([
    "2026-01-01","2026-01-19","2026-02-16","2026-04-03","2026-05-25","2026-06-19","2026-07-03","2026-09-07","2026-11-26","2026-12-25",
    "2027-01-01","2027-01-18","2027-02-15","2027-03-26","2027-05-31","2027-06-18","2027-07-05","2027-09-06","2027-11-25","2027-12-24",
    "2028-01-17","2028-02-21","2028-04-14","2028-05-29","2028-06-19","2028-07-04","2028-09-04","2028-11-23","2028-12-25"
  ]);
  const early=new Set(["2026-11-27","2026-12-24","2027-11-26","2028-07-03","2028-11-24"]);
  const eastern=new Intl.DateTimeFormat("en-US",{
    timeZone:"America/New_York",year:"numeric",month:"2-digit",day:"2-digit",
    weekday:"short",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"
  });
  function stockSession(nowMs){
    if(!Number.isFinite(nowMs)||!Number.isFinite(new Date(nowMs).getTime()))return {status:"unknown"};
    const v=Object.fromEntries(eastern.formatToParts(new Date(nowMs)).map(x=>[x.type,x.value]));
    if(!["2026","2027","2028"].includes(v.year))return {status:"unknown"};
    const date=[v.year,v.month,v.day].join("-");
    if(v.weekday==="Sat"||v.weekday==="Sun"||holidays.has(date))return {status:"closed"};
    const minute=Number(v.hour)*60+Number(v.minute),closeMinute=early.has(date)?780:960;
    return {status:minute>=570&&minute<closeMinute?"open":"closed",closeMinute,minute,second:Number(v.second)};
  }
  function regularStockHours(nowMs){return stockSession(nowMs).status==="open";}
  function assess(startSeconds,intervalMinutes,nowMs=Date.now(),isSpy=false){
    const interval=Number(intervalMinutes);
    const start=Number(startSeconds);
    if(![5,15].includes(interval)||!Number.isFinite(start)||start<=0||!Number.isFinite(nowMs))
      return {status:"INVALID",closeMs:null,behind:0,ageMs:null};
    const duration=interval*MINUTE;
    const closeMs=start*1000+duration;
    const ageMs=nowMs-closeMs;
    if(ageMs< -2000)return {status:"FUTURE",closeMs,behind:0,ageMs};
    if(isSpy){
      const session=stockSession(nowMs);
      if(session.status==="unknown")return {status:"SESSION_UNKNOWN",closeMs,behind:0,ageMs};
      if(session.status==="closed")return {status:"MARKET_CLOSED",closeMs,behind:0,ageMs};
      // The current day's first bar is not due immediately at the opening bell.
      if(session.minute*60+session.second<(570+interval)*60+GRACE_MS/1000)return {status:"SESSION_OPENING",closeMs,behind:0,ageMs};
    }
    const shouldHaveClosed=Math.floor((nowMs-GRACE_MS)/duration)*duration;
    const behind=Math.max(0,Math.floor((shouldHaveClosed-closeMs)/duration));
    return {status:behind>0?"DELAYED":"FRESH",closeMs,behind,ageMs};
  }
  return {assess,regularStockHours,stockSession,GRACE_MS};
});
