const test = require("node:test");
const assert = require("node:assert");
const { isReentry } = require("../lib/flags");

const now = Date.now();

test("no previous trade is not a re-entry", () => {
  assert.strictEqual(isReentry(null, now), false);
});

test("trade 5 minutes after a loss is a re-entry", () => {
  let last = { pnl_percent: -1.2, created_at: new Date(now - 5 * 60 * 1000).toISOString() };
  assert.strictEqual(isReentry(last, now), true);
});

test("trade 5 minutes after a win is not a re-entry", () => {
  let last = { pnl_percent: 0.8, created_at: new Date(now - 5 * 60 * 1000).toISOString() };
  assert.strictEqual(isReentry(last, now), false);
});

test("trade 30 minutes after a loss is not a re-entry", () => {
  let last = { pnl_percent: -2, created_at: new Date(now - 30 * 60 * 1000).toISOString() };
  assert.strictEqual(isReentry(last, now), false);
});
