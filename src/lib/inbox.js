/** Pure helpers for the private inbox (pages/Inbox.jsx). */
export const REPLY_LIMIT = 5000;
export const PAGE_SIZE = 20;
export const FILTERS = [
  { id: "all", label: "Inbox" },
  { id: "new", label: "Unread" },
  { id: "read", label: "Read" },
  { id: "replied", label: "Replied" },
  { id: "archived", label: "Archived" },
];

/** A message's status, from its timestamps. Archiving hides the others until the message is moved back. */
export function statusOf(m) {
  if (m.archived_at) return "archived";
  if (!m.read_at) return "new";
  return m.replied_at ? "replied" : "read";
}

/** Narrows a Supabase query to one of FILTERS. Mirrors statusOf. */
export function applyFilter(query, filter) {
  if (filter === "archived") return query.not("archived_at", "is", null);
  const q = query.is("archived_at", null);
  if (filter === "new") return q.is("read_at", null);
  if (filter === "read") return q.not("read_at", "is", null).is("replied_at", null);
  if (filter === "replied") return q.not("read_at", "is", null).not("replied_at", "is", null);
  return q;
}

/** `term` as a literal "contains" pattern for ILIKE. PostgREST reads * as a wildcard too, so it becomes "any character". */
export const likePattern = (term) =>
  `%${term.trim().toLowerCase().replace(/[\\%_]/g, "\\$&").replace(/\*/g, "_")}%`;

/** First letters of the first and last word of a name. */
export function initials(name) {
  const words = name.trim().split(/\s+/);
  return [words[0], words.length > 1 ? words.at(-1) : ""].map((w) => [...w][0] ?? "").join("").toUpperCase();
}

/** Time for today, day and month for this year, otherwise the full date. */
export function shortDate(iso, now = new Date()) {
  const d = new Date(iso);
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  }
  const year = d.getFullYear() === now.getFullYear() ? undefined : "numeric";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year });
}

export const fullDate = (iso) => new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
