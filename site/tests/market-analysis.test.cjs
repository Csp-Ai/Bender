"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { analyze } = require("../lib/market-analysis");

const voteNames = [
  "Short-term trend", "Intermediate trend", "Long-term structure", "Volume-weighted price",
  "MACD momentum", "RSI context", "Range breakout", "Volume confirmation"
];

function fixture(close, finalVolume = 100) {
  return Object.freeze(Array.from({ length: 210 }, (_, i) => {
    const price = close(i);
    return Object.freeze({
      t: 1700000000 + i * 300,
      o: price, h: price + 0.25, l: price - 0.25, c: price,
      v: i === 209 ? finalVolume : 100
    });
  }));
}

test("market core retains the 210 completed-candle minimum", () => {
  assert.throws(() => analyze(fixture(() => 100).slice(1)), /At least 210 completed candles/);
  const flat = analyze(fixture(() => 100));
  assert.equal(flat.bias, "NEUTRAL");
  assert.equal(flat.score, 0);
  assert.equal(flat.rsi, 50);
  assert.deepEqual(flat.votes.map(({ name }) => name), voteNames);
  assert.deepEqual(flat.votes.map(({ dir }) => dir), Array(8).fill(0));
  for (const series of [flat.e9, flat.e20, flat.e50, flat.e200]) {
    assert.deepEqual(series, Array(210).fill(100));
  }
});

test("rising, falling and conflicting candles preserve the previous eight-vote answers", () => {
  const up = analyze(fixture(i => 100 + i / 5 + i * i / 1000, 240));
  const down = analyze(fixture(i => 300 - i / 5 - i * i / 1000, 240));
  const conflicting = analyze(fixture(i => 100 + i / 2 - Math.max(0, i - 203) * 2));
  assert.deepEqual([up.score, up.bias, up.rsi], [7, "BULLISH", 100]);
  assert.deepEqual([down.score, down.bias, down.rsi], [-7, "BEARISH", 0]);
  assert.deepEqual([conflicting.score, conflicting.bias], [1, "NEUTRAL"]);
  assert.deepEqual(up.votes.map(({ dir }) => dir), [1, 1, 1, 1, 1, 0, 1, 1]);
  assert.deepEqual(down.votes.map(({ dir }) => dir), [-1, -1, -1, -1, -1, 0, -1, -1]);
  assert.deepEqual(conflicting.votes.map(({ dir }) => dir), [1, 1, 1, 1, -1, -1, -1, 0]);
  const expected = [183.045, 179.80000000140822, 171.5658591544916, 143.88999999999993];
  [up.e9, up.e20, up.e50, up.e200].forEach((items, i) => {
    assert.ok(Math.abs(items.at(-1) - expected[i]) < 1e-10);
  });
});

test("support and resistance use the 20 bars before the breakout, never the last bar", () => {
  const rows = [...fixture(i => i === 209 ? 130 : 100, 200)];
  rows[188] = { ...rows[188], h: 125, l: 75 };
  rows[189] = { ...rows[189], h: 109, l: 92 };
  rows[209] = { ...rows[209], h: 155, l: 80 };
  const read = analyze(rows);
  assert.equal(read.support, 92);
  assert.equal(read.resistance, 109);
  assert.equal(read.votes.find(v => v.name === "Range breakout").dir, 1);
  assert.equal(read.last, rows[209]);
});

test("no clock, market status or demo policy is used by deterministic analysis", () => {
  const rows = fixture(i => 100 + i);
  assert.deepEqual(analyze(rows), analyze(rows));
  const { t: older, ...bar } = rows.at(-1);
  const shifted = rows.map((r, i) => ({ ...r, t: older - 365 * 86400 + i * 300 }));
  const a = analyze(rows), b = analyze(shifted);
  assert.deepEqual(b, { ...a, last: { ...bar, t: shifted.at(-1).t } });
  assert.equal("warnings" in a, false);
  assert.equal("age" in a, false);
});
