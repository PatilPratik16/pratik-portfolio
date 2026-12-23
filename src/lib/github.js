/**
 * GitHub data layer: plain async functions, no React.
 *
 * Freshness model (stale-while-revalidate):
 *  - The last good result is kept in localStorage and shown instantly on the next visit.
 *  - It is re-fetched in the background whenever it is older than `refreshMinutes`.
 *  - Requests use `cache: "no-cache"`, so the browser revalidates with GitHub's ETag; unchanged data comes
 *    back as 304, which GitHub does not count against the 60 requests/hour limit.
 *  - If a refresh fails (offline, rate limit), the previous data stays on screen.
 *
 * Every request has a timeout, and each part (profile, repos, commits, contributions) can fail on its own.
 */

const API = "https://api.github.com";
const CONTRIB_API = "https://github-contributions-api.jogruber.de/v4";
const TIMEOUT_MS = 8000;
const CACHE_VERSION = "v2";
/** Cached data older than this is never shown, even as a fallback. */
const MAX_STALE_MS = 7 * 24 * 60 * 60 * 1000;

export const cacheKey = (username) => `gh:${CACHE_VERSION}:${username.toLowerCase()}`;

async function fetchJSON(url, signal) {
  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(), TIMEOUT_MS);
  // Abort if either the caller (unmount) or the timeout fires
  const onAbort = () => timeout.abort();
  if (signal?.aborted) timeout.abort();
  signal?.addEventListener("abort", onAbort);
  try {
    const res = await fetch(url, {
      signal: timeout.signal,
      cache: "no-cache",
      headers: url.startsWith(API) ? { Accept: "application/vnd.github+json" } : undefined,
    });
    if (!res.ok) {
      const err = new Error(`GitHub request failed (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
}

/* ---------- cache (localStorage can be full, disabled or blocked, so every call is guarded) ---------- */

/** Returns { data, savedAt } or null. Ignores entries older than MAX_STALE_MS or with an unknown shape. */
export function readCachedGitHubData(username) {
  try {
    localStorage.removeItem?.(`gh:v1:${username}`); // drop the old 60-minute cache format
    const raw = localStorage.getItem(cacheKey(username));
    if (!raw) return null;
    const { t, data } = JSON.parse(raw);
    if (!data || typeof t !== "number" || Date.now() - t > MAX_STALE_MS) return null;
    return { data, savedAt: t };
  } catch {
    return null;
  }
}

function writeCache(username, data) {
  try {
    localStorage.setItem(cacheKey(username), JSON.stringify({ t: Date.now(), data }));
  } catch {
    /* ignore quota/privacy errors; caching is an optimisation only */
  }
}

/* ---------- normalisers: keep only what the UI needs ---------- */

const toProfile = (u) => ({
  login: u.login,
  name: u.name,
  url: u.html_url,
  publicRepos: u.public_repos ?? 0,
  followers: u.followers ?? 0,
});

const toRepo = (r) => ({
  name: r.name,
  fullName: r.full_name,
  url: r.html_url,
  description: r.description,
  language: r.language,
  stars: r.stargazers_count ?? 0,
  pushedAt: r.pushed_at,
});

const toCommit = (source) => (c) => ({
  id: c.sha, // full SHA: unique key (short SHAs can collide)
  sha: c.sha.slice(0, 7),
  message: (c.commit?.message || "").split("\n")[0].trim(),
  date: c.commit?.author?.date || c.commit?.committer?.date,
  url: c.html_url,
  repo: source.name,
  repoFullName: source.fullName,
});

/** Turns the contribution API response into { total, days: [{ date, count, level }] } */
const toContributions = (c) => ({
  total: c?.total?.lastYear ?? 0,
  days: Array.isArray(c?.contributions) ? c.contributions : [],
});

/**
 * Is this commit yours? Matches your GitHub login as author or committer. Commits whose email
 * isn't linked to any GitHub account (author === null) are kept too: on your own repos they're
 * almost always yours, made from a machine with a different git email.
 */
export function isOwnCommit(c, username) {
  const login = username.toLowerCase();
  const author = c.author?.login?.toLowerCase();
  const committer = c.committer?.login?.toLowerCase();
  if (author === login || committer === login) return true;
  return c.author == null;
}

/**
 * Which repos to read commits from.
 * - `commitRepos` set → exactly those (bare "name" = yours, "owner/name" = any public repo), in that order.
 * - otherwise → your `commitSourceRepos` most recently pushed repos.
 */
export function resolveCommitSources(config, ownRepos) {
  const { username } = config;
  const pinned = (config.commitRepos || []).map((s) => String(s).trim()).filter(Boolean);
  if (pinned.length) {
    return pinned.map((entry) => {
      const fullName = entry.includes("/") ? entry : `${username}/${entry}`;
      const known = ownRepos?.find((r) => r.fullName.toLowerCase() === fullName.toLowerCase());
      return {
        name: known?.name || fullName.split("/")[1],
        fullName: known?.fullName || fullName,
        url: known?.url || `https://github.com/${fullName}`,
      };
    });
  }
  return (ownRepos || []).slice(0, config.commitSourceRepos ?? 3);
}

/**
 * Repo cards follow the commits feed: only repos with commits in it, latest commit first (same order as
 * the tabs). If there are no commits to go by, falls back to the most recently pushed repos.
 */
export function reposFromCommits(commits, ownRepos, limit) {
  const byName = new Map(ownRepos.map((r) => [r.fullName, r]));
  const active = [...new Set((commits || []).map((c) => c.repoFullName))].map((n) => byName.get(n)).filter(Boolean);
  return (active.length ? active : ownRepos).slice(0, limit);
}

/* ---------- public API ---------- */

/**
 * Always hits the network (with ETag revalidation). Never throws for partial failures: each field is
 * data or null. Fields that fail are filled from `previous` (the last cached result) when available.
 */
export async function fetchGitHubData(config, signal, previous = null) {
  const { username } = config;
  const exclude = new Set((config.excludeRepos || []).map((n) => n.toLowerCase()));

  const [profileRes, reposRes, contribRes] = await Promise.allSettled([
    fetchJSON(`${API}/users/${username}`, signal),
    fetchJSON(`${API}/users/${username}/repos?sort=pushed&per_page=50&type=owner`, signal),
    config.heatmap?.enabled ? fetchJSON(`${CONTRIB_API}/${username}?y=last`, signal) : Promise.resolve(null),
  ]);

  const ownRepos =
    reposRes.status === "fulfilled" && Array.isArray(reposRes.value)
      ? reposRes.value.filter((r) => !r.fork && !r.archived && !exclude.has(r.name.toLowerCase())).map(toRepo)
      : null;

  // Commit messages are no longer included in GitHub's events feed, so read them per repo.
  // Unfiltered request + isOwnCommit() so commits made with an unlinked email still count.
  let commits = null;
  const sources = resolveCommitSources(config, ownRepos);
  if (sources.length) {
    const perRepo = Math.min(Math.max(config.commitsPerRepo ?? 5, 1), 30);
    const results = await Promise.allSettled(
      sources.map((src) =>
        fetchJSON(`${API}/repos/${src.fullName}/commits?per_page=${perRepo * 2}`, signal).then((list) =>
          (Array.isArray(list) ? list : [])
            .filter((c) => isOwnCommit(c, username))
            .slice(0, perRepo)
            .map(toCommit(src))
        )
      )
    );
    const ok = results.filter((r) => r.status === "fulfilled");
    if (ok.length) {
      const seen = new Set();
      commits = ok
        .flatMap((r) => r.value)
        .filter((c) => c.date && !seen.has(c.repoFullName + c.id) && seen.add(c.repoFullName + c.id))
        .sort((a, b) => new Date(b.date) - new Date(a.date));
    }
  }

  const fresh = {
    profile: profileRes.status === "fulfilled" ? toProfile(profileRes.value) : null,
    repos: ownRepos ? reposFromCommits(commits ?? previous?.commits, ownRepos, config.repoCount) : null,
    topLanguage: ownRepos ? mostCommon(ownRepos.map((r) => r.language).filter(Boolean)) : null,
    commits,
    contributions: contribRes.status === "fulfilled" && contribRes.value ? toContributions(contribRes.value) : null,
  };

  // Keep the last good value for anything that failed this time
  const data = previous
    ? Object.fromEntries(Object.entries(fresh).map(([k, v]) => [k, v ?? previous[k] ?? null]))
    : fresh;

  // Only cache results worth showing again, so a temporary failure isn't remembered
  if (fresh.profile && fresh.repos) writeCache(username, data);
  return data;
}

/** Back-compat helper: cached data if younger than refreshMinutes, otherwise a network fetch. */
export async function loadGitHubData(config, signal) {
  const cached = readCachedGitHubData(config.username);
  if (cached && Date.now() - cached.savedAt < (config.refreshMinutes ?? 3) * 60_000) return cached.data;
  return fetchGitHubData(config, signal, cached?.data);
}

/**
 * Picks `limit` commits so one busy repo can't crowd out the others: the latest commit of every repo
 * first, then the next newest overall. Expects `commits` newest first and returns them newest first.
 */
export function mixCommits(commits, limit) {
  const seen = new Set();
  const latest = [];
  const rest = [];
  for (const c of commits) {
    if (seen.has(c.repoFullName)) rest.push(c);
    else {
      seen.add(c.repoFullName);
      latest.push(c);
    }
  }
  const picked = new Set([...latest, ...rest].slice(0, limit));
  return commits.filter((c) => picked.has(c));
}

export const hasGitHubData = (d) => !!(d && (d.profile || d.repos?.length || d.commits?.length));

function mostCommon(list) {
  const counts = list.reduce((m, x) => m.set(x, (m.get(x) || 0) + 1), new Map());
  let best = null;
  for (const [k, v] of counts) if (!best || v > best[1]) best = [k, v];
  return best?.[0] ?? null;
}

const rtf = typeof Intl !== "undefined" ? new Intl.RelativeTimeFormat("en", { numeric: "auto" }) : null;

/** "3 hours ago", "yesterday", "2 months ago". Future timestamps (clock skew) read as "just now". */
export function timeAgo(iso) {
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return "";
  const diff = (ts - Date.now()) / 1000;
  if (diff > -45) return "just now";
  const steps = [
    [60, "second"],
    [60, "minute"],
    [24, "hour"],
    [7, "day"],
    [4.345, "week"],
    [12, "month"],
    [Infinity, "year"],
  ];
  let value = diff;
  for (const [size, unit] of steps) {
    if (Math.abs(value) < size) return rtf ? rtf.format(Math.round(value), unit) : new Date(iso).toLocaleDateString();
    value /= size;
  }
  return new Date(iso).toLocaleDateString();
}
