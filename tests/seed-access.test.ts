import { test } from "node:test";
import assert from "node:assert/strict";
import { checkSeedAccess, type SeedAccessInput } from "../src/lib/seed-access";

const base: SeedAccessInput = {
  method: "POST",
  isDev: false,
  configuredSecret: "s3cret",
  headerSecret: null,
  querySecret: null,
};

test("production accepts POST with the correct header secret", () => {
  assert.deepEqual(checkSeedAccess({ ...base, headerSecret: "s3cret" }), { ok: true });
});

test("production rejects a wrong header secret", () => {
  const res = checkSeedAccess({ ...base, headerSecret: "nope" });
  assert.equal(res.ok, false);
  assert.equal(!res.ok && res.status, 403);
});

test("production ignores the query-string secret", () => {
  const res = checkSeedAccess({ ...base, querySecret: "s3cret" });
  assert.equal(res.ok, false);
  assert.equal(!res.ok && res.status, 403);
});

test("production hides the route for GET requests", () => {
  const res = checkSeedAccess({ ...base, method: "GET", headerSecret: "s3cret", querySecret: "s3cret" });
  assert.equal(res.ok, false);
  assert.equal(!res.ok && res.status, 404);
});

test("production hides the route when no secret is configured", () => {
  const res = checkSeedAccess({ ...base, configuredSecret: undefined, headerSecret: "x" });
  assert.equal(res.ok, false);
  assert.equal(!res.ok && res.status, 404);
});

test("development accepts the query-string secret on GET", () => {
  assert.deepEqual(
    checkSeedAccess({ ...base, isDev: true, method: "GET", querySecret: "s3cret" }),
    { ok: true },
  );
});

test("development rejects a missing or wrong secret when one is configured", () => {
  assert.equal(checkSeedAccess({ ...base, isDev: true }).ok, false);
  assert.equal(checkSeedAccess({ ...base, isDev: true, querySecret: "nope" }).ok, false);
});

test("development without a configured secret stays open", () => {
  assert.deepEqual(
    checkSeedAccess({ ...base, isDev: true, method: "GET", configuredSecret: undefined }),
    { ok: true },
  );
});
