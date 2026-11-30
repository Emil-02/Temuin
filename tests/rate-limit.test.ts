import { test } from "node:test";
import assert from "node:assert/strict";
import { rateLimit } from "../src/lib/rate-limit";

test("rateLimit allows up to the limit and blocks further calls", () => {
  const key = `test-limit-${process.pid}-1`;
  assert.equal(rateLimit(key, 2, 60_000), true);
  assert.equal(rateLimit(key, 2, 60_000), true);
  assert.equal(rateLimit(key, 2, 60_000), false);
});

test("rateLimit uses separate buckets per key", () => {
  const prefix = `test-limit-${process.pid}-2`;
  assert.equal(rateLimit(`${prefix}-a`, 1, 60_000), true);
  assert.equal(rateLimit(`${prefix}-b`, 1, 60_000), true);
  assert.equal(rateLimit(`${prefix}-a`, 1, 60_000), false);
});

test("rateLimit refills the bucket after the window expires", () => {
  const key = `test-limit-${process.pid}-3`;
  const originalNow = Date.now;
  let now = 1_000_000;
  Date.now = () => now;
  try {
    assert.equal(rateLimit(key, 1, 1_000), true);
    assert.equal(rateLimit(key, 1, 1_000), false);
    now += 1_001;
    assert.equal(rateLimit(key, 1, 1_000), true);
  } finally {
    Date.now = originalNow;
  }
});
