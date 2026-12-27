import { cleanContact, validateContact } from "../../src/lib/contact.js";
import { json, readJson } from "./http.js";

/**
 * Handles a contact form submission. Saving and emailing back each other up: the visitor only sees an error when
 * both fail. `getDb` is called lazily, so a missing database setup counts as a failed save.
 */
export async function handleContact(req, { ip, getDb, sendEmail, env, log = console.error }) {
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  const body = await readJson(req);
  if (!body) return json({ error: "invalid_request" }, 400);
  if (body.company) return json({ ok: true }); // honeypot: let the bot think it worked

  const errors = validateContact(body);
  if (Object.keys(errors).length) return json({ error: "invalid_fields", errors }, 400);
  const contact = cleanContact(body);

  let db = null;
  try {
    db = getDb();
    if (!(await db.allowAttempt(ip || "unknown"))) return json({ error: "rate_limited" }, 429);
  } catch (err) {
    log("Contact: rate limit check failed.", err.message);
  }

  const [saved, emailed] = await Promise.allSettled([
    (async () => {
      if (!db) throw new Error("No database");
      await db.saveMessage(contact);
    })(),
    (async () =>
      sendEmail(env.EMAILJS_TEMPLATE_ID, {
        form_name: contact.name,
        form_email: contact.email,
        reply_to: contact.email,
        to_name: "Pratik Patil",
        subject: contact.subject,
        message: contact.message,
      }))(),
  ]);
  if (saved.status === "rejected") log("Contact: saving failed.", saved.reason.message);
  if (emailed.status === "rejected") log("Contact: notification failed.", emailed.reason.message);

  const failed = saved.status === "rejected" && emailed.status === "rejected";
  return failed ? json({ error: "send_failed" }, 502) : json({ ok: true });
}
