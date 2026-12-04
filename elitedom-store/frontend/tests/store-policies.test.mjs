import { test } from "node:test";
import assert from "node:assert/strict";
import { hasApprovedStorePolicies, storePolicies, policyTopics } from "../src/lib/store-policies.ts";
test("unapproved policy information is not publishable", () => {
  assert.equal(hasApprovedStorePolicies({ ...storePolicies, approved: false }), false);
  assert.equal(hasApprovedStorePolicies({ ...storePolicies, approved: true, supportEmail: "" }), false);
});
test("all five policy topics require both languages and valid support details", () => {
  const pages = Object.fromEntries(policyTopics.map(topic => [topic, { en: ["Example test only"], ar: ["Test only"] }]));
  const approved = { approved: true, effectiveDate: "2026-12-05", supportEmail: "test@example.invalid", supportPhone: "+201000000000", pages };
  assert.equal(hasApprovedStorePolicies(approved), true);
  assert.equal(hasApprovedStorePolicies({ ...approved, pages: { ...pages, returns: { en: [], ar: ["Test"] } } }), false);
});
