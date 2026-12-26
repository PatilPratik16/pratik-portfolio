import { test } from "node:test";
import assert from "node:assert/strict";
import { initials, likePattern, shortDate, statusOf } from "./inbox.js";

test("statusOf", () => {
  const t = "2026-01-01T00:00:00Z";
  assert.equal(statusOf({}), "new");
  assert.equal(statusOf({ read_at: t }), "read");
  assert.equal(statusOf({ read_at: t, replied_at: t }), "replied");
  assert.equal(statusOf({ replied_at: t }), "new"); // marked unread again
  assert.equal(statusOf({ read_at: t, replied_at: t, archived_at: t }), "archived");
});

test("initials", () => {
  assert.deepEqual(["Avinash patil", "talha", " A b  C ", "😀 x", ""].map(initials), ["AP", "T", "AC", "😀X", ""]);
});

test("likePattern escapes wildcards", () => {
  assert.equal(likePattern(" 50%_A\\b* "), "%50\\%\\_a\\\\b_%");
});

test("shortDate", () => {
  const now = new Date(2026, 5, 15, 12);
  assert.equal(shortDate(new Date(2026, 5, 15, 9, 5), now), "09:05");
  assert.equal(shortDate(new Date(2026, 0, 2), now), "2 Jan");
  assert.equal(shortDate(new Date(2025, 0, 2), now), "2 Jan 2025");
});
