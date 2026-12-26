import { formatSize, LINK_DAYS, parseAttachments } from "../../src/lib/attachments.js";
import { REPLY_LIMIT } from "../../src/lib/inbox.js";
import { json, readJson } from "./http.js";

const UUID_RE = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Emails a reply to whoever sent the stored message. Only the inbox owner may call it. */
export async function handleReply(req, { getDb, sendEmail, env, log = console.error }) {
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  const token = /^Bearer (.+)$/i.exec(req.headers.get("authorization") ?? "")?.[1];
  if (!token) return json({ error: "unauthorized" }, 401);

  const owner = env.INBOX_OWNER_EMAIL?.trim().toLowerCase();
  let db, message, text, files;
  try {
    db = getDb();
    const user = await db.getUser(token);
    if (!user) return json({ error: "unauthorized" }, 401);
    if (!owner || user.email?.toLowerCase() !== owner) return json({ error: "forbidden" }, 403);

    const body = await readJson(req);
    text = typeof body?.body === "string" ? body.body.trim() : "";
    if (!UUID_RE.test(body?.messageId) || !text || text.length > REPLY_LIMIT) {
      return json({ error: "invalid_request" }, 400);
    }
    const attachments = parseAttachments(body.attachments, body.messageId);
    if (!attachments) return json({ error: "invalid_request" }, 400);
    // The recipient comes from here, never from the request
    message = await db.getMessage(body.messageId);
    if (!message) return json({ error: "not_found" }, 404);
    files = attachments.length ? await db.linkFiles(message.id, attachments) : [];
    if (!files) return json({ error: "missing_files" }, 409);
  } catch (err) {
    log("Reply: could not load the message or its files.", err.message);
    return json({ error: "unavailable" }, 503);
  }

  try {
    await sendEmail(env.EMAILJS_REPLY_TEMPLATE_ID, {
      to_email: message.email,
      to_name: message.name,
      reply_to: owner,
      subject: message.subject,
      reply: text,
      original_message: message.message,
      has_files: files.length > 0,
      files: files.map((f) => ({ name: f.name, size: formatSize(f.size), url: f.url })),
      link_days: LINK_DAYS,
    });
  } catch (err) {
    log("Reply: sending failed.", err.message);
    return json({ error: "send_failed" }, 502);
  }

  // The email is out: from here on, never answer with an error that invites sending it twice
  try {
    await db.saveReply(
      message.id,
      text,
      files.map(({ path, name, size }) => ({ path, name, size }))
    );
    return json({ ok: true, saved: true });
  } catch (err) {
    log("Reply: sent, but saving failed.", err.message);
    return json({ ok: true, saved: false });
  }
}
