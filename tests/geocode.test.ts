import { test } from "node:test";
import assert from "node:assert/strict";
import {
  coordinateCacheKey,
  formatPlaceName,
  isValidCoordinate,
} from "../src/lib/geocode";

test("formatPlaceName builds place, road, area and city without duplicates", () => {
  const name = formatPlaceName({
    name: "Universitas Muhammadiyah Makassar",
    address: {
      university: "Universitas Muhammadiyah Makassar",
      road: "Jalan Sultan Alauddin",
      neighbourhood: "Gunung Sari",
      city: "Makassar",
      state: "Sulawesi Selatan",
    },
  });
  assert.equal(
    name,
    "Universitas Muhammadiyah Makassar, Jalan Sultan Alauddin, Gunung Sari, Makassar",
  );
});

test("formatPlaceName drops the road when the result itself is that road", () => {
  const name = formatPlaceName({
    name: "Jalan Sultan Alauddin",
    address: { road: "Jalan Sultan Alauddin", city: "Makassar" },
  });
  assert.equal(name, "Jalan Sultan Alauddin, Makassar");
});

test("formatPlaceName falls back to POI keys and display_name", () => {
  assert.equal(
    formatPlaceName({ address: { amenity: "Perpustakaan", town: "Gowa" } }),
    "Perpustakaan, Gowa",
  );
  assert.equal(
    formatPlaceName({ display_name: "A, B, C, D, E, F" }),
    "A, B, C, D",
  );
});

test("formatPlaceName returns null for errors and empty results", () => {
  assert.equal(formatPlaceName({ error: "Unable to geocode" }), null);
  assert.equal(formatPlaceName({}), null);
});

test("formatPlaceName keeps names within the 160 character form limit", () => {
  const long = "x".repeat(120);
  const name = formatPlaceName({
    name: long,
    address: { road: "y".repeat(60), city: "Makassar" },
  });
  assert.ok(name !== null && name.length <= 160, `got ${name?.length}`);
  assert.equal(name, long);
});

test("coordinateCacheKey rounds to about 11 meters", () => {
  assert.equal(
    coordinateCacheKey(-5.1823412, 119.4512399),
    coordinateCacheKey(-5.18232, 119.45122),
  );
  assert.notEqual(
    coordinateCacheKey(-5.1823, 119.4512),
    coordinateCacheKey(-5.1825, 119.4512),
  );
});

test("isValidCoordinate rejects out-of-range and non-finite values", () => {
  assert.equal(isValidCoordinate(-5.18, 119.45), true);
  assert.equal(isValidCoordinate(91, 0), false);
  assert.equal(isValidCoordinate(0, 181), false);
  assert.equal(isValidCoordinate(Number.NaN, 0), false);
});
