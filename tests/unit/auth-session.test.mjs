import test from "node:test";
import assert from "node:assert/strict";
import { shouldApplyInitialSession } from "../../src/features/auth/authSession.mjs";

test("applies the initial session when no auth event has arrived", () => {
  assert.equal(shouldApplyInitialSession(0, 0), true);
});

test("ignores a stale initial session after an auth event", () => {
  assert.equal(shouldApplyInitialSession(0, 1), false);
});

test("compares the captured and current auth event versions", () => {
  assert.equal(shouldApplyInitialSession(3, 3), true);
  assert.equal(shouldApplyInitialSession(3, 4), false);
});
