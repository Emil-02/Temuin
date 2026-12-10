import { test } from "node:test";
import assert from "node:assert/strict";
import { safeNext } from "../src/lib/auth-flow";
import { requestOrigin } from "../src/lib/request-origin";

test("safeNext keeps internal paths and rejects open redirects", () => {
  assert.equal(safeNext("/claims/123?x=1"), "/claims/123?x=1");
  assert.equal(safeNext(undefined), "/dashboard");
  assert.equal(safeNext("https://evil.example"), "/dashboard");
  assert.equal(safeNext("//evil.example/path"), "/dashboard");
  assert.equal(safeNext("/\\evil.example"), "/dashboard");
});

test("requestOrigin prefers forwarded headers from the proxy", () => {
  const vercel = new Headers({
    host: "internal:3000",
    "x-forwarded-host": "temuin-kohl.vercel.app",
    "x-forwarded-proto": "https",
  });
  assert.equal(requestOrigin(vercel), "https://temuin-kohl.vercel.app");

  const nginx = new Headers({
    host: "129.225.33.173",
    "x-forwarded-proto": "http",
  });
  assert.equal(requestOrigin(nginx), "http://129.225.33.173");
});

test("requestOrigin defaults to http only for local hosts", () => {
  assert.equal(
    requestOrigin(new Headers({ host: "localhost:3000" })),
    "http://localhost:3000",
  );
  assert.equal(
    requestOrigin(new Headers({ host: "temuin.unismuh.ac.id" })),
    "https://temuin.unismuh.ac.id",
  );
});
