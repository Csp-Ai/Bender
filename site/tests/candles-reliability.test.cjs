"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");

const baseTime = Date.parse("2026-12-05T17:00:00Z");

function kraken(interval, count = 216) {
  const start = Math.floor(baseTime / 1000) - 220 * interval * 60;
  return {
    ok: true,
    json: async () => ({
      error: [],
      result: { XBTUSD: Array.from({ length: count }, (_, i) =>
        [start + i * interval * 60, 100, 110, 95, 105, 0, 15]) }
    })
  };
}

function yahoo(interval) {
  const timestamp = [];
  for (let day = 24; day < 24 + 10; day++) {
    // Nov 24 onward, with enough regular-session rows for both intervals.
    const open = Date.UTC(2026, 10, day, 14, 30) / 1000;
    for (let minute = 0; minute < 390; minute += interval) timestamp.push(open + minute * 60);
  }
  const values = n => timestamp.map(() => n);
  return { ok: true, json: async () => ({
    chart: { result: [{ timestamp, indicators: { quote: [{
      open: values(100), high: values(110), low: values(95), close: values(105), volume: values(15)
    }] } }] }
  }) };
}

function fixture(t, fetchImpl) {
  let now = baseTime;
  const calls = [];
  t.mock.method(Date, "now", () => now);
  t.mock.method(globalThis, "fetch", async (input, options) => {
    const url = new URL(input);
    calls.push(url);
    return fetchImpl(url, options, calls.length);
  });
  const path = require.resolve("../api/candles");
  delete require.cache[path];
  const handler = require(path);
  t.after(() => { delete require.cache[path]; });
  return {
    calls,
    tick: ms => { now += ms; },
    async get(symbol = "BTC/USD", interval = 5, method = "GET") {
      const reply = { headers: {} };
      const res = {
        setHeader(name, value) { reply.headers[name] = value; },
        status(code) { reply.status = code; return this; },
        json(body) { reply.body = body; return reply; }
      };
      await handler({ method, query: { symbol, interval } }, res);
      return reply;
    }
  };
}

test("parallel same-key requests share a validated read; a warm read preserves original timestamps", async t => {
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  const f = fixture(t, async () => { await gate; return kraken(5); });
  const first = f.get(), second = f.get();
  assert.equal(f.calls.length, 1);
  release();
  const [a, b] = await Promise.all([first, second]);
  assert.equal(a.status, 200);
  assert.equal(a.headers["Cache-Control"], "no-store, max-age=0");
  assert.deepEqual(b, a);
  assert.equal(a.body.observedAt, new Date(baseTime).toISOString());
  assert.equal(a.body.evidence.retrievedAt, a.body.observedAt);
  assert.equal(a.body.evidence.window.lastCandleClosedAt, a.body.lastCandleClosedAt);

  f.tick(4999);
  assert.deepEqual(await f.get(), a);
  assert.equal(f.calls.length, 1);
  f.tick(1);
  const next = await f.get();
  assert.equal(f.calls.length, 2);
  assert.equal(next.body.observedAt, new Date(baseTime + 5000).toISOString());
  assert.equal(next.body.lastCandleClosedAt, a.body.lastCandleClosedAt);
});

test("all four chart keys keep independent flights and cached data", async t => {
  const f = fixture(t, url => {
    const n = Number(url.searchParams.get("interval").replace("m", ""));
    return url.hostname === "api.kraken.com" ? kraken(n) : yahoo(n);
  });
  const keys = [["BTC/USD", 5], ["SPY", 5], ["BTC/USD", 15], ["SPY", 15]];
  const first = await Promise.all(keys.map(k => f.get(...k)));
  const second = await Promise.all(keys.map(k => f.get(...k)));
  assert.equal(f.calls.length, 4);
  assert.deepEqual(first.map(r => [r.status, r.body.symbol, r.body.interval, r.body.source]), [
    [200, "BTC/USD", 5, "KRAKEN"], [200, "SPY", 5, "YAHOO_FINANCE"],
    [200, "BTC/USD", 15, "KRAKEN"], [200, "SPY", 15, "YAHOO_FINANCE"]
  ]);
  assert.deepEqual(second, first);
  assert.equal((await f.get("ETH", 5)).status, 400);
  assert.equal((await f.get("SPY", 5, "POST")).status, 405);
  assert.equal(f.calls.length, 4);
});

test("provider failure and insufficient data are not cached; next read can recover", async t => {
  const f = fixture(t, (_url, _options, n) => {
    if (n === 1) throw new Error("upstream failure");
    return kraken(5, n === 2 ? 5 : 216);
  });
  const failed = await Promise.all([f.get(), f.get()]);
  assert.deepEqual(failed.map(r => r.status), [502, 502]);
  assert.equal(f.calls.length, 1);
  assert.equal((await f.get()).status, 503);
  assert.equal((await f.get()).status, 200);
  assert.equal(f.calls.length, 3);
});

test("a shared deadline releases a stalled flight even if the transport ignores abort", async t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let lateResponse, firstSignal;
  const f = fixture(t, (_url, { signal }, n) => {
    if (n === 1) {
      firstSignal = signal;
      return new Promise(resolve => { lateResponse = resolve; });
    }
    return kraken(5);
  });
  const failed = Promise.all([f.get(), f.get()]);
  t.mock.timers.tick(8500);
  assert.deepEqual((await failed).map(r => r.status), [502, 502]);
  assert.equal(firstSignal.aborted, true);
  f.tick(8500);
  const recovered = await f.get();
  assert.equal(f.calls.length, 2);
  assert.equal(recovered.status, 200);
  lateResponse(kraken(5));
  assert.deepEqual(await f.get(), recovered);
});

test("SPY still tries the existing alternate Yahoo feed within the active deadline", async t => {
  const f = fixture(t, (_url, _options, n) => n === 1 ? { ok: false, status: 503 } : yahoo(5));
  assert.equal((await f.get("SPY")).body.source, "YAHOO_FINANCE");
  assert.deepEqual(f.calls.map(u => u.hostname), ["query1.finance.yahoo.com", "query2.finance.yahoo.com"]);
});

test("SPY skips remaining provider attempts when the shared deadline expires", async t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const f = fixture(t, (_url, { signal }) => new Promise((_resolve, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason), { once: true });
  }));
  const result = f.get("SPY");
  t.mock.timers.tick(8500);
  assert.equal((await result).status, 502);
  assert.deepEqual(f.calls.map(u => u.hostname), ["query1.finance.yahoo.com"]);
});
