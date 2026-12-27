import { createHmac } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { BUCKET, LINK_DAYS } from "../../src/lib/attachments.js";

const RATE = { limit: 5, windowSeconds: 600 };

const unwrap = ({ data, error }) => {
  if (error) throw new Error(`Supabase: ${error.message}`);
  return data;
};

/** Database access with the secret key, which bypasses Row Level Security. Server only. */
export function createDb(env = process.env) {
  const url = env.VITE_SUPABASE_URL;
  const key = env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error("Supabase environment variables are missing");
  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(5000) }) },
  });

  return {
    /** Counts this attempt; false when the IP has used up its allowance. Only a hash of the IP is stored. */
    async allowAttempt(ip) {
      return unwrap(
        await client.rpc("register_contact_attempt", {
          p_ip_hash: createHmac("sha256", key).update(ip).digest("hex"),
          p_limit: RATE.limit,
          p_window_seconds: RATE.windowSeconds,
        })
      );
    },
    async saveMessage(message) {
      unwrap(await client.from("messages").insert(message));
    },
    /** The verified user behind an access token, or null. */
    async getUser(token) {
      const { data, error } = await client.auth.getUser(token);
      return error ? null : data.user;
    },
    async getMessage(id) {
      return unwrap(await client.from("messages").select("id,name,email,subject,message").eq("id", id).maybeSingle());
    },
    /** Stores the reply and marks its message as replied, in one transaction. */
    async saveReply(messageId, body, attachments) {
      unwrap(
        await client.rpc("save_reply", {
          p_message_id: messageId,
          p_body: body,
          // Left out when empty, so plain replies also work before reply-attachments.sql has been run
          ...(attachments.length && { p_attachments: attachments }),
        })
      );
    },
    /** Adds each uploaded file's real size and an expiring download link; null when one isn't in storage. */
    async linkFiles(messageId, attachments) {
      const bucket = client.storage.from(BUCKET);
      const stored = unwrap(await bucket.list(messageId, { limit: 1000 }));
      const sizes = new Map(stored.map((f) => [`${messageId}/${f.name}`, f.metadata?.size ?? 0]));
      if (!attachments.every((a) => sizes.has(a.path))) return null;
      return Promise.all(
        attachments.map(async (a) => {
          const { signedUrl } = unwrap(
            await bucket.createSignedUrl(a.path, LINK_DAYS * 24 * 60 * 60, { download: a.name })
          );
          return { ...a, size: sizes.get(a.path), url: signedUrl };
        })
      );
    },
  };
}
