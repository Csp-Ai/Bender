"use strict";
(function(){
 const $=id=>document.getElementById(id),form=$("brief-form"),market=$("brief-market"),target=$("brief-results");
 let seq=0,controller;
 function reset(){seq++;controller?.abort();$("brief-interval-label").hidden=market.value==="sports";$("brief-sport-label").hidden=market.value!=="sports";target.textContent="Ready to check the selected workspace.";}
 function render(result,structure){
  target.replaceChildren();const h=document.createElement("h2");h.textContent=result.status==="unavailable"?"Evidence unavailable":result.status==="unreviewed"?"Needs review":"Observed evidence";target.append(h);
  if(structure){
   const heading=document.createElement("h3");heading.textContent=structure.status==="last-session"?"Historical chart read (market closed)":"Market structure";target.append(heading);
   const lines=structure.message?[structure.message]:[structure.summary,structure.momentum,structure.range,structure.opposing,structure.watch,...structure.warnings];
   for(const line of lines){const p=document.createElement("p");p.textContent=line;target.append(p);}
  }
  for(const [title,items] of [["What we observed",result.facts],["What remains unknown",result.gaps]]){
   const heading=document.createElement("h3");heading.textContent=title;target.append(heading);
   const ul=document.createElement("ul");for(const item of items){const li=document.createElement("li");li.textContent=item.text;if(item.source){const small=document.createElement("small");small.textContent="Source: "+item.source+(item.retrievedAt?" · Retrieved "+item.retrievedAt:"");li.append(small);}ul.append(li);}if(items.length)target.append(ul);
  }
 }
 market.addEventListener("change",reset);$("brief-interval").addEventListener("change",reset);$("brief-sport").addEventListener("change",reset);
 form.addEventListener("submit",async ev=>{
  ev.preventDefault();const id=++seq;controller?.abort();const request=new AbortController();controller=request;const timer=setTimeout(()=>request.abort(),12000);target.textContent="Checking the selected source...";
  try{
   const path=market.value==="sports"?"/research-bets/api/sports/slate?"+new URLSearchParams({sport:$("brief-sport").value,tz:Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC"}):"/api/candles?"+new URLSearchParams({symbol:market.value,interval:$("brief-interval").value});
   const response=await fetch(path,{signal:request.signal,cache:"no-store"});const data=await response.json();
   if(id!==seq)return;
   const chart=market.value!=="sports",selection={instrument:market.value,interval:Number($("brief-interval").value)};
   const matched=chart?window.BenderChartResponse.match(data,selection):data?.evidence?.instrument===$("brief-sport").value;
   const result=window.BenderEvidenceReasoning.reason(response.ok&&matched?data.evidence:null);
   const structure=chart&&response.ok&&result.status==="observed"?window.BenderMarketBrief.fromCandles(data,selection):null;
   render(result,structure);
  }catch{if(id===seq)render(window.BenderEvidenceReasoning.reason(null));}finally{clearTimeout(timer);}
 });
})();
