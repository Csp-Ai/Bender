"use strict";

const assert = require("node:assert/strict");

const marketHref = (market) => `/markets.html?market=${market}`;
const linksTo = (html, target) => html.includes(`href="${target}"`);
const checks = [
  ["Bender Home", "/", "text", (html) => {
    assert.match(html, /class="platform-home"/);
    for (const path of [marketHref("BTC"), marketHref("SPY"), "/research-bets", "/intelligence.html"]) {
      assert.ok(linksTo(html, path), `Missing workspace link: ${path}`);
    }
  }],
  ...["BTC", "SPY"].map((market) => [`${market} workspace`, marketHref(market), "text", (html) => {
    assert.ok(linksTo(html, "/") && linksTo(html, "/research-bets"), "Missing parent navigation");
    assert.match(html, /market-entry\.js/);
  }]),
  ...["/research-bets", "/research-bets/ingest"].map((path) => [path, path, "text", (html) => {
    for (const target of ["/", marketHref("BTC"), marketHref("SPY")]) {
      assert.ok(linksTo(html, target), `Missing parent navigation: ${target}`);
    }
  }]),
  ["Evidence Brief", "/intelligence.html", "text", (html) => {
    assert.match(html, /id="brief-form"/);
    assert.ok(linksTo(html, "/"), "Missing Home link");
  }],
  ...["BTC/USD", "SPY"].flatMap((symbol) => [5, 15].map((interval) => [
    `${symbol} ${interval}m evidence`,
    "/api/candles?" + new URLSearchParams({ symbol, interval }),
    "json",
    ({ evidence }) => {
      assert.equal(evidence?.schemaVersion, 1);
      assert.equal(evidence.kind, "chart_observation");
      assert.equal(evidence.status, "observed");
      assert.equal(evidence.instrument, symbol);
      assert.equal(evidence.intervalMinutes, interval);
      assert.ok((symbol === "SPY" ? ["YAHOO_FINANCE", "ALPACA_IEX"] : ["KRAKEN"]).includes(evidence.source), "Unexpected source");
      assert.ok(Number.isSafeInteger(evidence.window?.sampleCount) && evidence.window.sampleCount > 0, "No completed candles");
      assert.ok(Date.parse(evidence.window.lastCandleClosedAt) <= Date.parse(evidence.retrievedAt), "Invalid source times");
    },
  ])),
  ["NFL schedule evidence", "/research-bets/api/sports/slate?sport=NFL&tz=America%2FPhoenix", "json", ({ evidence, data }) => {
    assert.equal(evidence?.schemaVersion, 1);
    assert.equal(evidence.kind, "sports_schedule");
    assert.equal(evidence.instrument, "NFL");
    assert.equal(evidence.window?.timeZone, "America/Phoenix");
    assert.equal(evidence.status, "observed");
    assert.equal(evidence.source, "The Odds API");
    assert.ok(["live", "cache"].includes(evidence.mode));
    assert.ok(Array.isArray(data?.games));
    assert.equal(evidence.window.sampleCount, data.games.length);
  }],
];

async function smoke(baseUrl, fetchImpl = fetch) {
  const base = new URL(baseUrl);
  if (!["http:", "https:"].includes(base.protocol) || base.username || base.password) {
    throw new Error("Supply a plain HTTP(S) deployment URL.");
  }
  const results = [];
  for (const [name, path, format, verify] of checks) {
    try {
      const res = await fetchImpl(new URL(path, base), { redirect: "manual", signal: AbortSignal.timeout(12000) });
      if (res.status === 503 && name === "NFL schedule evidence") {
        const data = await res.json();
        assert.equal(data?.evidence?.kind, "sports_schedule");
        assert.equal(data.evidence.status, "unavailable");
        assert.equal(data.data, null);
        results.push({ name, status: "DEGRADED", detail: "Provider unavailable; response did not invent games." });
        continue;
      }
      assert.equal(res.status, 200, `Expected HTTP 200, got ${res.status}`);
      verify(await res[format]());
      results.push({ name, status: "PASS" });
    } catch (error) {
      results.push({ name, status: "FAIL", detail: error.message });
    }
  }
  return results;
}

if (require.main === module) {
  smoke(process.argv[2] || "https://bender-one-nu.vercel.app/").then((results) => {
    for (const { name, status, detail } of results) console.log(`${status} ${name}${detail ? ": " + detail : ""}`);
    process.exitCode = results.some(({ status }) => status !== "PASS") ? 1 : 0;
  }).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

module.exports = { smoke };
