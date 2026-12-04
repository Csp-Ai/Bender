"use strict";
(function(){
  const pair=document.getElementById("pair");
  if(!pair)return;
  const market=new URLSearchParams(location.search).get("market");
  if(market==="SPY")pair.value="SPY";
  else if(market==="BTC")pair.value="BTC/USD";
  function sync(){
    const active=pair.value==="SPY"?"SPY":"BTC";
    for(const a of document.querySelectorAll("[data-workspace]")){
      if(a.dataset.workspace===active)a.setAttribute("aria-current","page");
      else a.removeAttribute("aria-current");
    }
  }
  pair.addEventListener("change",sync);sync();
  if(location.hash==="#history"){const history=document.getElementById("history");if(history)history.open=true;}
})();
