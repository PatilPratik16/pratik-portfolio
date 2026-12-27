import { test } from "node:test";
import assert from "node:assert/strict";
import { handleReply } from "./replyHandler.js";

const ID = "7b0c1c1e-1111-4222-8333-444455556666";
const STORED = { id: ID, name: "Jane", email: "jane@example.com", subject: "Collaboration", message: "Hello there" };
const boom = async () => {
  throw new Error("down");
};

async function reply({ token = "good", user = { email: "Owner@example.com" }, body = {}, db = {}, sendEmail, env } = {}) {
  const calls = { saved: [], emails: [] };
  const fakeDb = {
    getUser: async (t) => (t === "good" ? user : null),
    getMessage: async (id) => (id === ID ? STORED : null),
    linkFiles: async (id, list) => list.map((a) => ({ ...a, size: 2048, url: `https://files.example/${a.path}` })),
    saveReply: async (...args) => void calls.saved.push(args),
    ...db,
  };
  const req = new Request("http://x/api/reply", {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: JSON.stringify({ messageId: ID, body: " Hi Jane! ", ...body }),
  });
  const res = await handleReply(req, {
    getDb: () => fakeDb,
    sendEmail: sendEmail ?? (async (...args) => void calls.emails.push(args)),
    env: env ?? { INBOX_OWNER_EMAIL: "owner@example.com", EMAILJS_REPLY_TEMPLATE_ID: "reply" },
    log: () => {},
  });
  return { status: res.status, body: await res.json(), ...calls };
}

const assertNothingSent = (r) => assert.equal(r.emails.length + r.saved.length, 0);

test("owner: sends to the stored address, then saves", async () => {
  const r = await reply();
  assert.deepEqual(r.body, { ok: true, saved: true });
  assert.equal(r.emails[0][0], "reply");
  assert.equal(r.emails[0][1].to_email, "jane@example.com");
  assert.equal(r.emails[0][1].reply_to, "owner@example.com");
  assert.deepEqual(r.saved, [[ID, "Hi Jane!", []]]);
});

test("a recipient in the request is ignored", async () => {
  const r = await reply({ body: { to_email: "victim@example.com", email: "victim@example.com" } });
  assert.equal(r.emails[0][1].to_email, "jane@example.com");
});

test("logged out or bad token: 401", async () => {
  for (const token of [null, "expired"]) {
    const r = await reply({ token });
    assert.equal(r.status, 401);
    assertNothingSent(r);
  }
});

test("another logged-in user, or no owner configured: 403", async () => {
  for (const options of [{ user: { email: "other@example.com" } }, { user: {} }, { env: {} }, { user: {}, env: {} }]) {
    const r = await reply(options);
    assert.equal(r.status, 403);
    assertNothingSent(r);
  }
});

test("invalid input: 400; unknown message: 404", async () => {
  for (const body of [{ body: "  " }, { body: "x".repeat(5001) }, { messageId: "1" }, { messageId: null }]) {
    const r = await reply({ body });
    assert.equal(r.status, 400);
    assertNothingSent(r);
  }
  assert.equal((await reply({ body: { messageId: ID.replace("7", "8") } })).status, 404);
});

test("sending fails: 502 and not marked as replied", async () => {
  const r = await reply({ sendEmail: boom });
  assert.equal(r.status, 502);
  assert.equal(r.saved.length, 0);
});

test("sent but not saved: reports success, so it isn't sent twice", async () => {
  const r = await reply({ db: { saveReply: boom } });
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, { ok: true, saved: false });
});

test("database down: 503, nothing sent", async () => {
  const r = await reply({ db: { getUser: boom } });
  assert.equal(r.status, 503);
  assertNothingSent(r);
});

const FILE = { path: `${ID}/00000000-0000-4000-8000-000000000001`, name: "cv.pdf" };

test("attachments: links go in the email, and only the file's details are saved", async () => {
  const r = await reply({ body: { attachments: [FILE] } });
  assert.deepEqual(r.body, { ok: true, saved: true });
  assert.equal(r.emails[0][1].has_files, true);
  assert.deepEqual(r.emails[0][1].files, [{ name: "cv.pdf", size: "2 KB", url: `https://files.example/${FILE.path}` }]);
  assert.deepEqual(r.saved, [[ID, "Hi Jane!", [{ ...FILE, size: 2048 }]]]);
});

test("no attachments: storage isn't touched", async () => {
  const r = await reply({ db: { linkFiles: boom } });
  assert.equal(r.status, 200);
  assert.equal(r.emails[0][1].has_files, false);
});

test("attachments of another message, or malformed: 400; not uploaded: 409; storage down: 503", async () => {
  const other = { ...FILE, path: FILE.path.replace("7b", "8b") };
  for (const [options, status] of [
    [{ body: { attachments: [other] } }, 400],
    [{ body: { attachments: "x" } }, 400],
    [{ body: { attachments: [FILE] }, db: { linkFiles: async () => null } }, 409],
    [{ body: { attachments: [FILE] }, db: { linkFiles: boom } }, 503],
  ]) {
    const r = await reply(options);
    assert.equal(r.status, status);
    assertNothingSent(r);
  }
});
