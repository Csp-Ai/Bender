"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { smoke } = require("../qa/release-smoke.cjs");

const nav = '<a href="/"></a><a href="/markets.html?market=BTC"></a><a href="/markets.html?market=SPY"></a><a href="/research-bets"></a><a href="/intelligence.html"></a>';
const html = `<body class="platform-home">${nav}<form id="brief-form"></form><script src="market-entry.js"></script></body>`;

function fixture({ sportsDown = false, wrongSymbol = false, redirect = false } = {}) {
  let requests = 0;
  const fetch = async (url, options) => {
    requests++;
    assert.equal(url.origin, "https://bender.test");
    assert.equal(options.redirect, "manual");
    if (url.pathname === "/" && redirect) return new Response(null, { status: 302 });
    if (url.pathname === "/api/candles") {
      const symbol = url.searchParams.get("symbol");
      return Response.json({ evidence: {
        schemaVersion: 1, kind: "chart_observation", status: "observed",
        instrument: wrongSymbol && symbol === "BTC/USD" ? "SPY" : symbol,
        intervalMinutes: Number(url.searchParams.get("interval")),
        source: symbol === "SPY" ? "YAHOO_FINANCE" : "KRAKEN",
        retrievedAt: "2026-01-01T00:05:04Z",
        window: { sampleCount: 1, lastCandleClosedAt: "2026-01-01T00:05:00Z" },
      } });
    }
    if (url.pathname.endsWith("/sports/slate")) {
      const evidence = {
        schemaVersion: 1, kind: "sports_schedule", instrument: "NFL",
        status: sportsDown ? "unavailable" : "observed",
        source: sportsDown ? null : "The Odds API",
        mode: sportsDown ? null : "cache",
        window: { timeZone: "America/Phoenix", sampleCount: sportsDown ? null : 0 },
      };
      return Response.json({ evidence, data: sportsDown ? null : { games: [] } }, { status: sportsDown ? 503 : 200 });
    }
    return new Response(html);
  };
  return { fetch, requests: () => requests };
}

test("release smoke checks all eleven read-only targets, including a valid empty schedule", async () => {
  const stub = fixture();
  const results = await smoke("https://bender.test/", stub.fetch);
  assert.equal(stub.requests(), 11);
  assert.ok(results.every(({ status }) => status === "PASS"));
});

test("release smoke reports provider degradation without treating it as passing", async () => {
  const results = await smoke("https://bender.test/", fixture({ sportsDown: true }).fetch);
  assert.equal(results.at(-1).status, "DEGRADED");
});

test("release smoke catches redirects and mislabelled market evidence", async () => {
  const results = await smoke("https://bender.test/", fixture({ wrongSymbol: true, redirect: true }).fetch);
  assert.deepEqual(results.filter(({ status }) => status === "FAIL").map(({ name }) => name),
    ["Bender Home", "BTC/USD 5m evidence", "BTC/USD 15m evidence"]);
});
