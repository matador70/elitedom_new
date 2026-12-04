import assert from "node:assert/strict";
import { test } from "node:test";
import { clearGuestCartSessionId, getGuestCartSessionId, readGuestCartSessionId } from "../src/lib/guest-cart.ts";

test("guest cart session is created once, persisted, and reset explicitly", () => {
  const values = new Map();
  const oldWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      localStorage: {
        getItem: (key) => values.get(key) ?? null,
        setItem: (key, value) => values.set(key, value),
        removeItem: (key) => values.delete(key),
      },
    },
  });
  try {
    assert.equal(readGuestCartSessionId(), undefined);
    const first = getGuestCartSessionId();
    assert.equal(typeof first, "string");
    assert.ok(first.length > 0);
    assert.equal(getGuestCartSessionId(), first);
    assert.equal(readGuestCartSessionId(), first);
    clearGuestCartSessionId();
    assert.equal(readGuestCartSessionId(), undefined);
    assert.notEqual(getGuestCartSessionId(), first);
  } finally {
    if (oldWindow) Object.defineProperty(globalThis, "window", oldWindow);
    else delete globalThis.window;
  }
});
