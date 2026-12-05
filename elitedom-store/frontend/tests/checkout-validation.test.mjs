import assert from "node:assert/strict";
import test from "node:test";
import { validateDeliveryDetails } from "../src/lib/checkout-validation.ts";
const valid = {
  fullName: "Test Buyer",
  email: "buyer@example.com",
  phone: "01012345678",
  governorate: "Cairo",
  area: "Cairo",
  street: "123 Test Street",
};
test("accepts the Egyptian mobile prefixes supported by checkout", () => {
  for (const phone of [
    "01012345678",
    "01112345678",
    "01212345678",
    "01512345678",
    "+201012345678",
  ])
    assert.deepEqual(validateDeliveryDetails({ ...valid, phone }, "en"), {});
});
test("invalid guest details identify fields without discarding valid input", () => {
  const result = validateDeliveryDetails(
    { ...valid, fullName: " ", phone: "01312345678", email: "invalid" },
    "en",
  );
  assert.deepEqual(Object.keys(result).sort(), ["email", "fullName", "phone"]);
  assert.equal(result.street, undefined);
});
test("combined delivery address respects the server 500-character limit", () => {
  assert.equal(
    validateDeliveryDetails(
      { ...valid, area: "a".repeat(80), street: "s".repeat(400) },
      "en",
    ).street,
    undefined,
  );
  assert.ok(
    validateDeliveryDetails(
      { ...valid, area: "a".repeat(100), street: "s".repeat(401) },
      "en",
    ).street,
  );
});
test("Arabic errors provide Arabic recovery instructions", () => {
  const result = validateDeliveryDetails(
    { ...valid, phone: "bad", street: "x" },
    "ar",
  );
  assert.match(result.phone, /[\u0600-\u06ff]/);
  assert.match(result.street, /[\u0600-\u06ff]/);
});

test("COD email is optional; electronic payment requires it", () => {
  assert.deepEqual(validateDeliveryDetails({...valid, email:""}, "en"), {});
  assert.ok(validateDeliveryDetails({...valid, email:""}, "en", true).email);
});
test("governorate required and Arabic phone digits accepted", () => {
  assert.ok(validateDeliveryDetails({...valid, governorate:""}, "en").governorate);
  assert.deepEqual(validateDeliveryDetails({...valid, phone:"٠١٠ ١٢٣٤٥٦٧٨"}, "ar"), {});
});
