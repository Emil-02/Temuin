import { test } from "node:test";
import assert from "node:assert/strict";
import {
  canActAsFinder,
  isStaff,
  normalizeIdLast4,
  staffCanView,
} from "../src/lib/custody";

test("isStaff covers officers and admins only", () => {
  assert.equal(isStaff("officer"), true);
  assert.equal(isStaff("admin"), true);
  assert.equal(isStaff("user"), false);
  assert.equal(isStaff(null), false);
});

test("canActAsFinder: the finder decides while they hold the item", () => {
  const found = { user_id: "finder", custody: "FINDER" as const };
  assert.equal(canActAsFinder(found, "finder", "user"), true);
  assert.equal(canActAsFinder(found, "someone", "officer"), false);
  assert.equal(canActAsFinder(found, "someone", "admin"), false);
});

test("canActAsFinder: a pending deposit still belongs to the finder", () => {
  const found = { user_id: "finder", custody: "PENDING_POST" as const };
  assert.equal(canActAsFinder(found, "finder", "user"), true);
  assert.equal(canActAsFinder(found, "officer-1", "officer"), false);
});

test("canActAsFinder: staff take over once the item is at the post", () => {
  const found = { user_id: "finder", custody: "POST" as const };
  assert.equal(canActAsFinder(found, "officer-1", "officer"), true);
  assert.equal(canActAsFinder(found, "admin-1", "admin"), true);
  assert.equal(canActAsFinder(found, "finder", "user"), false);
  assert.equal(canActAsFinder(found, "someone", "user"), false);
});

test("staffCanView only opens deposited or stored items to staff", () => {
  assert.equal(staffCanView({ custody: "FINDER" }, "officer"), false);
  assert.equal(staffCanView({ custody: "PENDING_POST" }, "officer"), true);
  assert.equal(staffCanView({ custody: "POST" }, "officer"), true);
  assert.equal(staffCanView({ custody: "POST" }, "user"), false);
});

test("normalizeIdLast4 keeps the last four alphanumerics", () => {
  assert.equal(normalizeIdLast4("105841119124"), "9124");
  assert.equal(normalizeIdLast4("7371-0123-4567-89ab"), "89AB");
  assert.equal(normalizeIdLast4(" 12 34 "), "1234");
  assert.equal(normalizeIdLast4("12-3"), null);
});
