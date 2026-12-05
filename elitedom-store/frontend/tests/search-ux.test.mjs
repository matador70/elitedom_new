import assert from "node:assert/strict";
import test from "node:test";
import { normalizeSearchQuery } from "../src/lib/search-ux.ts";
test("Arabic category aliases are resolved without distorting model numbers", () => {
  assert.equal(normalizeSearchQuery(" ماوس "), "mouse");
  assert.equal(normalizeSearchQuery("لوحة   مفاتيح"), "keyboard");
  assert.equal(normalizeSearchQuery("JBL Tune 760BT"), "JBL Tune 760BT");
});

test("prototype names remain literal search terms", () => {
  for (const query of ["constructor", "toString", "__proto__"]) assert.equal(normalizeSearchQuery(query), query);
});
