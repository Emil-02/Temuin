import { test } from "node:test";
import assert from "node:assert/strict";
import {
  clamp01,
  combineDateTime,
  formatDistance,
  haversineKm,
  l2normalize,
  textSimilarity,
  tokenize,
} from "../src/lib/utils";

test("haversineKm returns zero for identical coordinates and ~111 km per degree of latitude", () => {
  assert.equal(haversineKm(-6.2, 106.8, -6.2, 106.8), 0);
  const km = haversineKm(0, 0, 1, 0);
  assert.ok(km > 111 && km < 112, `expected ~111.2 km, got ${km}`);
});

test("formatDistance uses meters below 1 km and rounded kilometers above", () => {
  assert.equal(formatDistance(0.12), "±120 meter");
  assert.equal(formatDistance(0.001), "±10 meter");
  assert.equal(formatDistance(1.25), "±1.3 km");
  assert.equal(formatDistance(12.4), "±12 km");
});

test("textSimilarity ignores stopwords and case", () => {
  assert.equal(textSimilarity("Tas Hitam di dekat kampus", "tas hitam kampus"), 1);
  assert.equal(textSimilarity("tas", "sepatu"), 0);
  assert.equal(textSimilarity("", "tas"), 0);
  assert.deepEqual(tokenize("Tas hitam DI kampus"), ["tas", "hitam", "kampus"]);
});

test("l2normalize and clamp01 keep similarity helpers in range", () => {
  const normalized = l2normalize([3, 4]);
  assert.ok(Math.abs(normalized[0] - 0.6) < 1e-9);
  assert.ok(Math.abs(normalized[1] - 0.8) < 1e-9);
  assert.deepEqual(l2normalize([0, 0]), [0, 0]);
  assert.equal(clamp01(-1), 0);
  assert.equal(clamp01(2), 1);
  assert.equal(clamp01(0.4), 0.4);
});

test("combineDateTime defaults to local noon when time is missing", () => {
  const date = combineDateTime("2026-11-25", null);
  assert.equal(date.getFullYear(), 2026);
  assert.equal(date.getMonth(), 10);
  assert.equal(date.getDate(), 25);
  assert.equal(date.getHours(), 12);
  assert.equal(combineDateTime("2026-11-25", "08:30:15").getHours(), 8);
});
