import { test } from "node:test";
import assert from "node:assert/strict";
import { sendEmail } from "./emailjs.js";

const env = { EMAILJS_SERVICE_ID: "s", EMAILJS_PUBLIC_KEY: "pub", EMAILJS_PRIVATE_KEY: "priv" };

test("posts the template with the private key", async () => {
  let sent;
  await sendEmail("t", { a: 1 }, { env, fetch: async (url, init) => ((sent = JSON.parse(init.body)), new Response("OK")) });
  assert.deepEqual(sent, { service_id: "s", template_id: "t", user_id: "pub", accessToken: "priv", template_params: { a: 1 } });
});

test("throws when EmailJS refuses or a variable is missing", async () => {
  const refuse = async () => new Response("Gmail_API: Invalid grant", { status: 412 });
  await assert.rejects(sendEmail("t", {}, { env, fetch: refuse }), /412/);
  await assert.rejects(sendEmail(undefined, {}, { env, fetch: refuse }), /missing/);
  await assert.rejects(sendEmail("t", {}, { env: {}, fetch: refuse }), /missing/);
});
