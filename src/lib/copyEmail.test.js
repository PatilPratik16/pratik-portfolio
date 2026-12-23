/**
 * Tests for copyEmail. Run with: npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { copyEmail } from "./copyEmail.js";

const spy = () => {
  const calls = [];
  const fn = (...args) => calls.push(args);
  fn.calls = calls;
  return fn;
};

test("copies the address, toasts and resolves true", async () => {
  const written = [];
  const toast = spy();
  const openMail = spy();
  const ok = await copyEmail(toast, { email: "me@example.com", clipboard: { writeText: async (t) => written.push(t) }, openMail });
  assert.equal(ok, true);
  assert.deepEqual(written, ["me@example.com"]);
  assert.equal(toast.calls.length, 1);
  assert.equal(openMail.calls.length, 0);
});

test("falls back to mailto and resolves false when the clipboard refuses", async () => {
  const toast = spy();
  const openMail = spy();
  const ok = await copyEmail(toast, {
    email: "me@example.com",
    clipboard: { writeText: async () => { throw new Error("NotAllowedError"); } },
    openMail,
  });
  assert.equal(ok, false);
  assert.equal(toast.calls.length, 0, "no 'copied' toast when nothing was copied");
  assert.deepEqual(openMail.calls, [["mailto:me@example.com"]]);
});

test("falls back to mailto when there is no clipboard API", async () => {
  const openMail = spy();
  assert.equal(await copyEmail(spy(), { email: "a@b.co", clipboard: undefined, openMail }), false);
  assert.deepEqual(openMail.calls, [["mailto:a@b.co"]]);
});

test("works without a toast function", async () => {
  assert.equal(await copyEmail(undefined, { email: "a@b.co", clipboard: { writeText: async () => {} } }), true);
});
