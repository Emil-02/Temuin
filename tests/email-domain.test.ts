import { test } from "node:test";
import assert from "node:assert/strict";
import { isAllowedEmail, parseEmailDomains } from "../src/lib/email-domain";

test("parseEmailDomains trims, lowercases and drops a leading @", () => {
  assert.deepEqual(
    parseEmailDomains(" @Unismuh.ac.id , student.unismuh.ac.id,, "),
    ["unismuh.ac.id", "student.unismuh.ac.id"],
  );
  assert.deepEqual(parseEmailDomains(undefined), []);
});

test("isAllowedEmail allows every address when no domain is configured", () => {
  assert.equal(isAllowedEmail("someone@gmail.com", []), true);
});

test("isAllowedEmail accepts the domain and its subdomains only", () => {
  const domains = ["unismuh.ac.id"];
  assert.equal(isAllowedEmail("dosen@unismuh.ac.id", domains), true);
  assert.equal(
    isAllowedEmail("105841119124@Student.Unismuh.ac.id", domains),
    true,
  );
  assert.equal(isAllowedEmail("x@gmail.com", domains), false);
  assert.equal(isAllowedEmail("x@fakeunismuh.ac.id", domains), false);
  assert.equal(isAllowedEmail("x@unismuh.ac.id.evil.com", domains), false);
  assert.equal(isAllowedEmail("not-an-email", domains), false);
});
