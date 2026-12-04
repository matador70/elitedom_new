import assert from "node:assert/strict";
import { test } from "node:test";
import { CART_MAX_QUANTITY, purchasableQuantityLimit } from "../src/lib/commerce-rules.ts";

test("cart quantity cap mirrors the API contract", () => {
  assert.equal(CART_MAX_QUANTITY, 100);
});

test("in-stock quantity is bounded by available stock", () => {
  for (const quantity of [1, 25, 99, 100]) {
    assert.equal(purchasableQuantityLimit(quantity, false), quantity);
  }
});

test("out-of-stock and negative stock permit no units", () => {
  assert.equal(purchasableQuantityLimit(0, false), 0);
  assert.equal(purchasableQuantityLimit(-4, false), 0);
});

test("warehouse stock above the request cap does not increase the limit", () => {
  assert.equal(purchasableQuantityLimit(1000, false), CART_MAX_QUANTITY);
});

test("dropshipping still respects the cart request cap", () => {
  for (const stock of [0, 1, 1000]) {
    assert.equal(purchasableQuantityLimit(stock, true), CART_MAX_QUANTITY);
  }
});
