/**
 * Pure helpers for the intro documentary: parse a YouTube / Vimeo / file URL, build privacy-friendly
 * embed URLs and poster URLs, and read/write the `?video=1&t=90` deep link. No React, no DOM, never throws.
 */

const YT_ID = /^[A-Za-z0-9_-]{11}$/;
const VIMEO_ID = /^\d+$/;
const VIMEO_HASH = /^[A-Za-z0-9]+$/;
const FILE_EXT = /\.(mp4|webm|mov)$/i;

const YT_HOSTS = new Set(["youtube.com", "youtube-nocookie.com", "youtu.be", "music.youtube.com"]);
const VIMEO_HOSTS = new Set(["vimeo.com", "player.vimeo.com"]);

const none = () => ({ provider: null, id: null, startSeconds: 0 });

/**
 * "1:30" → 90, "1:02:03" → 3723, "90" / 90 → 90, "1m30s" / "90s" / "1h2m3s" → seconds.
 * Anything unparseable → 0.
 */
export function toSeconds(value) {
  if (typeof value === "number") return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  if (typeof value !== "string") return 0;
  const s = value.trim().toLowerCase();
  if (!s) return 0;
  if (/^\d+(\.\d+)?$/.test(s)) return Math.floor(Number(s));
  if (/^\d+(:\d{1,2}){1,2}$/.test(s)) return s.split(":").reduce((acc, n) => acc * 60 + Number(n), 0);
  const m = s.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);
  if (m && (m[1] || m[2] || m[3])) return Number(m[1] || 0) * 3600 + Number(m[2] || 0) * 60 + Number(m[3] || 0);
  return 0;
}

/** "90" → "1:30", 3723 → "1:02:03". */
export function formatTime(value) {
  const total = toSeconds(value);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const sec = String(total % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
}

function toUrl(raw) {
  let candidate = raw;
  if (candidate.startsWith("//")) candidate = `https:${candidate}`;
  else if (!/^[a-z][a-z\d+.-]*:/i.test(candidate)) candidate = `https://${candidate}`;
  const url = new URL(candidate);
  return url.protocol === "https:" || url.protocol === "http:" ? url : null;
}

/** Start time from `?t=`, `?start=` or a `#t=` fragment. */
function startFrom(url) {
  const hashT = new URLSearchParams(url.hash.replace(/^#/, "")).get("t");
  return toSeconds(url.searchParams.get("t") ?? url.searchParams.get("start") ?? hashT ?? 0);
}

function parseYouTube(url, host) {
  const parts = url.pathname.split("/").filter(Boolean);
  let id = null;
  if (host === "youtu.be") id = parts[0];
  else if (parts[0] === "watch") id = url.searchParams.get("v");
  else if (["shorts", "embed", "live", "v"].includes(parts[0])) id = parts[1];
  if (!id || !YT_ID.test(id)) return none();
  return { provider: "youtube", id, startSeconds: startFrom(url) };
}

function parseVimeo(url, host) {
  const parts = url.pathname.split("/").filter(Boolean);
  let idx;
  if (host === "player.vimeo.com") idx = parts[0] === "video" ? 1 : -1;
  else idx = parts.findIndex((p) => VIMEO_ID.test(p));
  const id = idx >= 0 ? parts[idx] : null;
  if (!id || !VIMEO_ID.test(id)) return none();
  const next = parts[idx + 1];
  const h = url.searchParams.get("h") || (next && VIMEO_HASH.test(next) ? next : null);
  const result = { provider: "vimeo", id, startSeconds: startFrom(url) };
  if (h && VIMEO_HASH.test(h)) result.h = h;
  return result;
}

function parse(input) {
  if (typeof input !== "string") return none();
  const raw = input.trim();
  if (!raw || /\s/.test(raw)) return none();

  const path = raw.split(/[?#]/)[0];
  if (FILE_EXT.test(path)) {
    if (/^[a-z][a-z\d+.-]*:/i.test(raw) && !/^https?:\/\//i.test(raw)) return none();
    const t = raw.match(/#t=([^&]+)/);
    return { provider: "file", id: raw, startSeconds: t ? toSeconds(t[1]) : 0 };
  }

  const url = toUrl(raw);
  if (!url) return none();
  const host = url.hostname.toLowerCase().replace(/^(www\.|m\.)/, "");
  if (YT_HOSTS.has(host)) return parseYouTube(url, host);
  if (VIMEO_HOSTS.has(host)) return parseVimeo(url, host);
  return none();
}

/**
 * Parse a video link into `{ provider: "youtube" | "vimeo" | "file" | null, id, startSeconds }`
 * (Vimeo unlisted links also carry `h`). Never throws.
 */
export function parseVideoUrl(url) {
  try {
    return parse(url);
  } catch {
    return none();
  }
}

const startOf = (parsed, opts) => toSeconds(opts?.start ?? parsed?.startSeconds ?? 0);

/** The player URL to load after the click. YouTube uses the privacy-enhanced domain; Vimeo sends Do Not Track. */
export function embedUrl(parsed, opts = {}) {
  if (!parsed?.provider) return null;
  const s = startOf(parsed, opts);
  if (parsed.provider === "youtube") {
    return `https://www.youtube-nocookie.com/embed/${parsed.id}?autoplay=1&rel=0&playsinline=1&modestbranding=1&start=${s}`;
  }
  if (parsed.provider === "vimeo") {
    const h = parsed.h ? `&h=${parsed.h}` : "";
    return `https://player.vimeo.com/video/${parsed.id}?autoplay=1&dnt=1&title=0&byline=0&portrait=0${h}#t=${s}s`;
  }
  return parsed.id;
}

/** A link to the video on its own site ("Open on YouTube ↗"). `null` for self-hosted files. */
export function watchUrl(parsed, opts = {}) {
  const s = startOf(parsed, opts);
  if (parsed?.provider === "youtube") return `https://www.youtube.com/watch?v=${parsed.id}${s ? `&t=${s}s` : ""}`;
  if (parsed?.provider === "vimeo") return `https://vimeo.com/${parsed.id}${parsed.h ? `/${parsed.h}` : ""}${s ? `#t=${s}s` : ""}`;
  return null;
}

export function providerName(parsed) {
  return { youtube: "YouTube", vimeo: "Vimeo" }[parsed?.provider] ?? null;
}

/** Custom poster if given; otherwise YouTube's own HD thumbnail; otherwise `null`. */
export function posterUrl(parsed, custom) {
  if (typeof custom === "string" && custom.trim()) return custom.trim();
  if (parsed?.provider === "youtube") return `https://i.ytimg.com/vi/${parsed.id}/maxresdefault.jpg`;
  return null;
}

/** Lower-res YouTube thumbnail that always exists (maxres is missing for some uploads). */
export function fallbackPosterUrl(parsed) {
  return parsed?.provider === "youtube" ? `https://i.ytimg.com/vi/${parsed.id}/hqdefault.jpg` : null;
}

/** Origins worth a `<link rel="preconnect">` just before the click. */
export function preconnectOrigins(parsed) {
  if (parsed?.provider === "youtube") return ["https://www.youtube-nocookie.com", "https://i.ytimg.com"];
  if (parsed?.provider === "vimeo") return ["https://player.vimeo.com", "https://i.vimeocdn.com"];
  return [];
}

/** Reads `?video=1&t=90` from a query string. */
export function readDeepLink(search) {
  try {
    const params = new URLSearchParams(search || "");
    return { video: params.get("video") === "1", t: toSeconds(params.get("t") ?? 0) };
  } catch {
    return { video: false, t: 0 };
  }
}

/** Returns `href` with `video`/`t` set (open) or removed (closed). Other params and the hash are kept. */
export function withVideoParams(href, { open, t = 0 } = {}) {
  try {
    const url = new URL(href);
    url.searchParams.delete("video");
    url.searchParams.delete("t");
    if (open) {
      url.searchParams.set("video", "1");
      const s = toSeconds(t);
      if (s) url.searchParams.set("t", String(s));
    }
    return url.toString();
  } catch {
    return href;
  }
}

/** Normalises config chapters to `{ start, time, label }`, dropping incomplete entries. */
export function normalizeChapters(chapters) {
  if (!Array.isArray(chapters)) return [];
  return chapters
    .filter((c) => c && c.label && c.time !== undefined && c.time !== null && c.time !== "")
    .map((c) => ({ start: toSeconds(c.time), time: formatTime(c.time), label: String(c.label) }));
}
