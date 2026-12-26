import { BUCKET } from "./attachments";
import { supabase } from "./supabase";

const ERRORS = {
  unauthorized: "Your login has expired. Copy your draft, then log in again.",
  forbidden: "This account isn't allowed to reply.",
  not_found: "This message no longer exists.",
  missing_files: "An attached file could not be found, so nothing was sent. Remove your files and add them again.",
  send_failed: "The reply could not be sent. Your draft is still here.",
  unavailable: "The server is unavailable. Nothing was sent, and your draft is still here.",
};
const NOT_SET_UP =
  "File storage isn't set up yet, so nothing was sent. Run supabase/reply-attachments.sql in the Supabase SQL Editor, then try again. Your draft is still here.";
const UNSURE = "Lost the connection, so the reply may have been sent. Check your Gmail before trying again.";

const uploaded = new Set(); // paths already in storage, so trying again doesn't upload them twice

/** Uploads one file. Its path is unique, so "already exists" means an earlier try got it there. */
async function upload(path, file) {
  if (uploaded.has(path)) return;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file);
  if (error && String(error.statusCode) !== "409") throw error;
  uploaded.add(path);
}

/** Uploads the files, then has the server email the reply. Returns `{ ok, saved }` or `{ error }` with text to show. */
export async function sendReply(messageId, { text, files }, onStage) {
  if (files.length) {
    onStage("upload");
    const results = await Promise.allSettled(files.map(({ key, file }) => upload(`${messageId}/${key}`, file)));
    const failed = files.filter((_, i) => results[i].status === "rejected").map(({ file }) => `“${file.name}”`);
    // No bucket, or no permission to add to it: the SQL file creates both
    const notSetUp = results.some((r) => ["403", "404"].includes(String(r.reason?.statusCode)));
    if (notSetUp) return { error: NOT_SET_UP };
    if (failed.length) return { error: `Could not upload ${failed.join(", ")}. Nothing was sent, and your draft is still here.` };
  }

  onStage("send");
  try {
    const { data } = await supabase.auth.getSession();
    const res = await fetch("/api/reply", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` },
      body: JSON.stringify({
        messageId,
        body: text,
        attachments: files.map(({ key, file }) => ({ path: `${messageId}/${key}`, name: file.name })),
      }),
    });
    const result = await res.json();
    if (result.ok) return result;
    return { error: ERRORS[result.error] ?? "The reply could not be sent. Your draft is still here." };
  } catch {
    return { error: UNSURE };
  }
}

/** Deletes every file uploaded for a message, including ones from replies that were never sent. */
export async function removeFiles(messageId) {
  const bucket = supabase.storage.from(BUCKET);
  const { data } = await bucket.list(messageId, { limit: 1000 });
  if (data?.length) await bucket.remove(data.map((f) => `${messageId}/${f.name}`));
}
