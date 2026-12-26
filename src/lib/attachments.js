/** Files attached to inbox replies: rules and helpers shared by the browser and the Netlify Function. */
export const BUCKET = "reply-files"; // private; created by supabase/reply-attachments.sql
export const MAX_FILES = 5;
export const MAX_FILE_BYTES = 10 * 1024 * 1024; // also enforced by the bucket
export const LINK_DAYS = 30; // how long the download links in the email work
const MAX_NAME = 200;

export function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  const kb = Math.round(bytes / 1024);
  return kb < 1024 ? `${kb} KB` : `${Number((bytes / 1024 / 1024).toFixed(1))} MB`;
}

/** A name that is safe to show and to download as: no paths or control characters, and the extension survives. */
export function cleanName(name) {
  // eslint-disable-next-line no-control-regex
  const clean = String(name ?? "").replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069/\\]/g, "_").trim();
  if (clean.length <= MAX_NAME) return clean || "file";
  const ext = /\.[^.]{1,10}$/.exec(clean)?.[0] ?? "";
  return clean.slice(0, MAX_NAME - ext.length).toWellFormed() + ext;
}

/** Adds picked files to a draft's `[{ key, file }]`. What doesn't fit the rules is left out and explained in `errors`. */
export function addFiles(current, picked, newKey = () => crypto.randomUUID()) {
  const files = [...current];
  const errors = [];
  for (const file of picked) {
    const same = ({ file: f }) => f.name === file.name && f.size === file.size && f.lastModified === file.lastModified;
    if (files.some(same)) continue;
    if (!file.size) errors.push(`“${file.name}” is empty or a folder.`);
    else if (file.size > MAX_FILE_BYTES) errors.push(`“${file.name}” is larger than ${formatSize(MAX_FILE_BYTES)}.`);
    else if (files.length >= MAX_FILES) {
      errors.push(`You can attach up to ${MAX_FILES} files.`);
      break;
    } else files.push({ key: newKey(), file });
  }
  return { files, errors };
}

const FILE_RE = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

/** The request's attachments as `[{ path, name }]`, or null when invalid. Only files of this message are accepted. */
export function parseAttachments(value, messageId) {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > MAX_FILES) return null;
  const prefix = `${messageId}/`;
  const ok = value.every(
    (a) =>
      typeof a?.path === "string" &&
      typeof a.name === "string" &&
      a.path.startsWith(prefix) &&
      FILE_RE.test(a.path.slice(prefix.length))
  );
  if (!ok || new Set(value.map((a) => a.path)).size !== value.length) return null;
  return value.map((a) => ({ path: a.path, name: cleanName(a.name) }));
}
