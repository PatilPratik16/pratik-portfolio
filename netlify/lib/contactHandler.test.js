import { test } from "node:test";
import assert from "node:assert/strict";
import { handleContact } from "./contactHandler.js";

const VALID = { name: " Jane Doe ", email: "jane@example.com", subject: "Collaboration", message: "Hello, let's talk.", company: "" };
const boom = async () => {
  throw new Error("down");
};

async function submit({ body = VALID, method = "POST", allowed = true, db = {}, sendEmail, getDb } = {}) {
  const calls = { saved: [], emails: [], ips: [], logs: [] };
  const fakeDb = {
    allowAttempt: async (ip) => (calls.ips.push(ip), allowed),
    saveMessage: async (m) => void calls.saved.push(m),
    ...db,
  };
  const req = new Request("http://x/api/contact", {
    method,
    body: method === "GET" ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  });
  const res = await handleContact(req, {
    ip: "1.2.3.4",
    getDb: getDb ?? (() => fakeDb),
    sendEmail: sendEmail ?? (async (...args) => void calls.emails.push(args)),
    env: { EMAILJS_TEMPLATE_ID: "tpl" },
    log: (...args) => calls.logs.push(args.join(" ")),
  });
  return { status: res.status, body: await res.json(), ...calls };
}

test("saves the trimmed message and sends the notification", async () => {
  const r = await submit();
  assert.equal(r.status, 200);
  assert.deepEqual(r.saved, [{ name: "Jane Doe", email: "jane@example.com", subject: "Collaboration", message: "Hello, let's talk." }]);
  assert.equal(r.emails[0][0], "tpl");
  assert.equal(r.emails[0][1].reply_to, "jane@example.com");
  assert.deepEqual(r.ips, ["1.2.3.4"]);
});

test("the answer reveals nothing but the outcome", async () => {
  assert.deepEqual((await submit()).body, { ok: true });
  assert.deepEqual((await submit({ sendEmail: boom, db: { saveMessage: boom } })).body, { error: "send_failed" });
});

test("rejects invalid input without saving or sending", async () => {
  const bad = [
    { ...VALID, name: "J" },
    { ...VALID, name: "J".repeat(101) },
    { ...VALID, email: "nope" },
    { ...VALID, email: "a@b.com,victim@c.com" },
    { ...VALID, subject: "Anything" },
    { ...VALID, message: "short" },
    { ...VALID, message: "x".repeat(5001) },
    { ...VALID, message: { evil: true } },
    "not json",
    "[]",
    "x".repeat(60_000),
  ];
  for (const body of bad) {
    const r = await submit({ body });
    assert.equal(r.status, 400);
    assert.equal(r.saved.length + r.emails.length, 0);
  }
  assert.equal((await submit({ method: "GET" })).status, 405);
});

test("line breaks in the name cannot reach the email subject", async () => {
  const r = await submit({ body: { ...VALID, name: "Jane\r\nBcc: x" } });
  assert.equal(r.emails[0][1].form_name, "Jane Bcc: x");
});

test("honeypot: pretends to work, does nothing", async () => {
  const r = await submit({ body: { ...VALID, company: "Bot Inc" } });
  assert.equal(r.status, 200);
  assert.equal(r.saved.length + r.emails.length, 0);
});

test("rate limited: 429, nothing saved or sent", async () => {
  const r = await submit({ allowed: false });
  assert.equal(r.status, 429);
  assert.equal(r.saved.length + r.emails.length, 0);
});

test("saving fails: the email still goes out", async () => {
  const r = await submit({ db: { saveMessage: boom } });
  assert.equal(r.status, 200);
  assert.equal(r.emails.length, 1);
});

test("database down or not set up: the email still goes out", async () => {
  for (const options of [
    { db: { allowAttempt: boom, saveMessage: boom } },
    { getDb: () => { throw new Error("missing variables"); } },
  ]) {
    const r = await submit(options);
    assert.equal(r.status, 200);
    assert.equal(r.emails.length, 1);
  }
});

test("email fails: the message is still saved", async () => {
  const r = await submit({ sendEmail: boom });
  assert.equal(r.status, 200);
  assert.equal(r.saved.length, 1);
});

test("both fail: 502, and the logs hold no personal data", async () => {
  const r = await submit({ sendEmail: boom, db: { saveMessage: boom } });
  assert.equal(r.status, 502);
  assert.doesNotMatch(r.logs.join(), /jane|1\.2\.3\.4/i);
});
