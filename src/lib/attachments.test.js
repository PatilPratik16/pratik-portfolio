import { test } from "node:test";
import assert from "node:assert/strict";
import { addFiles, cleanName, formatSize, MAX_FILE_BYTES, parseAttachments } from "./attachments.js";

const file = (name, size = 10, lastModified = 1) => ({ name, size, lastModified });
const names = (r) => r.files.map((f) => f.file.name);

test("formatSize", () => {
  assert.deepEqual([500, 2048, 1024 * 1024 - 1, 1.5 * 1024 * 1024].map(formatSize), ["500 B", "2 KB", "1 MB", "1.5 MB"]);
});

test("cleanName removes paths and control characters, and keeps the extension", () => {
  assert.equal(cleanName("../a\\b\n.pdf"), ".._a_b_.pdf");
  assert.equal(cleanName("cod\u202efdp.exe"), "cod_fdp.exe");
  assert.equal(cleanName("résumé 履歴書.pdf"), "résumé 履歴書.pdf");
  assert.equal(cleanName("  "), "file");
  const long = cleanName(`${"x".repeat(300)}.pdf`);
  assert.equal(long.length, 200);
  assert.ok(long.endsWith(".pdf"));
});

test("addFiles: accepts up to the size limit; rejects empty and larger files but keeps the rest", () => {
  const r = addFiles([], [file("empty", 0), file("max", MAX_FILE_BYTES), file("big", MAX_FILE_BYTES + 1), file("ok")]);
  assert.deepEqual(names(r), ["max", "ok"]);
  assert.equal(r.errors.length, 2);
});

test("addFiles: stops at five files, counting the ones already there", () => {
  const first = addFiles([], ["1", "2", "3", "4"].map((n) => file(n)));
  const r = addFiles(first.files, ["5", "6", "7"].map((n) => file(n)));
  assert.deepEqual(names(r), ["1", "2", "3", "4", "5"]);
  assert.equal(r.errors.length, 1);
});

test("addFiles: the same file twice is added once; a same-named different file is kept", () => {
  const r = addFiles([], [file("a"), file("a"), file("a", 11)]);
  assert.deepEqual(names(r), ["a", "a"]);
  assert.notEqual(r.files[0].key, r.files[1].key);
});

test("parseAttachments", () => {
  const id = "7b0c1c1e-1111-4222-8333-444455556666";
  const path = `${id}/00000000-0000-4000-8000-000000000001`;
  assert.deepEqual(parseAttachments(undefined, id), []);
  assert.deepEqual(parseAttachments([{ path, name: "a/b.pdf", url: "x" }], id), [{ path, name: "a_b.pdf" }]);
  for (const bad of [
    null,
    "x",
    [null],
    [{ path }],
    [{ path: 1, name: "a" }],
    [{ path: `${id}/../x`, name: "a" }],
    [{ path: path.replace("7b", "8b"), name: "a" }], // another message's file
    [{ path, name: "a" }, { path, name: "b" }],
    Array.from({ length: 6 }, (_, i) => ({ path: path.slice(0, -1) + i, name: "a" })),
  ]) {
    assert.equal(parseAttachments(bad, id), null);
  }
});
