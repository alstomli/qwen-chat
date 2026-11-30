import assert from "node:assert/strict";
import { test } from "node:test";
import { isOneOf, isRecord } from "../src/lib/narrowing";

test("isRecord accepts plain and null-prototype objects", () => {
  assert.equal(isRecord({}), true);
  assert.equal(isRecord({ a: 1 }), true);
  assert.equal(isRecord(Object.create(null)), true);
});

test("isRecord rejects null, arrays and primitives", () => {
  for (const value of [null, undefined, [], [1], "text", 0, 1, true, Symbol("s"), 1n]) {
    assert.equal(isRecord(value), false);
  }
});

test("isOneOf accepts only members of the allowed list", () => {
  const modes = ["off", "auto", "always"] as const;
  assert.equal(isOneOf(modes, "auto"), true);
  assert.equal(isOneOf(modes, "never"), false);
  assert.equal(isOneOf(modes, ""), false);
});

test("isOneOf rejects non-string values", () => {
  const modes = ["off", "auto"] as const;
  for (const value of [undefined, null, 0, {}, ["off"], true]) {
    assert.equal(isOneOf(modes, value), false);
  }
});

test("isOneOf narrows to the union", () => {
  const modes = ["off", "auto"] as const;
  const value: unknown = "off";
  if (isOneOf(modes, value)) {
    const narrowed: "off" | "auto" = value;
    assert.equal(narrowed, "off");
  } else {
    assert.fail("expected a member");
  }
});
