"use strict";
// Compatibility for bookmarked chart-section links from older Bender releases.
// Root without a legacy chart hash always stays Home; no sports redirects.
if(["#history","#chart-section","#poly-panel"].includes(location.hash)){
  location.replace("/markets.html"+location.hash);
}
