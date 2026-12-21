/**
 * GitHub data layer: plain async functions, no React.
 * Every request has a timeout, every result is cached in localStorage, and each part
 * (profile, repos, commits, contributions) can fail on its own without breaking the others.
 */

const API = "https://api.github.com";
const CONTRIB_API = "https://github-contributions-api.jogruber.de/v4";
const TIMEOUT_MS = 8000;
const CACHE_VERSION = "v1";

async function fetchJSON(url, signal) {
  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(), TIMEOUT_MS);
  // Abort if either the caller (unmount) or the timeout fires
  const onAbort = () => timeout.abort();
  signal?.addEventListener("abort", onAbort);
  try {
    const res = await fetch(url, {
      signal: timeout.signal,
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

function readCache(key, maxAgeMs) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const { t, data } = JSON.parse(raw);
    return Date.now() - t < maxAgeMs ? data : null;
  } catch {
    return null;
  }
}

function writeCache(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify({ t: Date.now(), data }));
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

const toCommit = (repo) => (c) => ({
  sha: c.sha.slice(0, 7),
  message: (c.commit?.message || "").split("\n")[0],
  date: c.commit?.author?.date || c.commit?.committer?.date,
  url: c.html_url,
  repo: repo.name,
});

/** Turns the contribution API response into { total, days: [{ date, count, level }] } */
const toContributions = (c) => ({
  total: c?.total?.lastYear ?? 0,
  days: Array.isArray(c?.contributions) ? c.contributions : [],
});

/* ---------- public API ---------- */

/**
 * Loads everything the GitHub section shows. Never throws for partial failures:
 * each field is either data or null, plus `errors` for debugging.
 */
export async function loadGitHubData(config, signal) {
  const { username } = config;
  const cacheKey = `gh:${CACHE_VERSION}:${username}`;
  const cached = readCache(cacheKey, config.cacheMinutes * 60_000);
  if (cached) return cached;

  const exclude = new Set((config.excludeRepos || []).map((n) => n.toLowerCase()));

  const [profileRes, reposRes, contribRes] = await Promise.allSettled([
    fetchJSON(`${API}/users/${username}`, signal),
    fetchJSON(`${API}/users/${username}/repos?sort=pushed&per_page=30&type=owner`, signal),
    config.heatmap?.enabled ? fetchJSON(`${CONTRIB_API}/${username}?y=last`, signal) : Promise.resolve(null),
  ]);

  const repos =
    reposRes.status === "fulfilled"
      ? reposRes.value.filter((r) => !r.fork && !r.archived && !exclude.has(r.name.toLowerCase())).map(toRepo)
      : null;

  // Commit messages are no longer included in GitHub's events feed, so read them per repo
  let commits = null;
  if (repos?.length) {
    const sources = repos.slice(0, config.commitSourceRepos);
    const results = await Promise.allSettled(
      sources.map((repo) =>
        fetchJSON(`${API}/repos/${repo.fullName}/commits?per_page=5&author=${username}`, signal).then((list) =>
          list.map(toCommit(repo))
        )
      )
    );
    const merged = results.filter((r) => r.status === "fulfilled").flatMap((r) => r.value);
    commits = merged
      .filter((c) => c.date)
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, config.commitCount);
  }

  const data = {
    profile: profileRes.status === "fulfilled" ? toProfile(profileRes.value) : null,
    repos: repos ? repos.slice(0, config.repoCount) : null,
    topLanguage: repos ? mostCommon(repos.map((r) => r.language).filter(Boolean)) : null,
    commits,
    contributions: contribRes.status === "fulfilled" && contribRes.value ? toContributions(contribRes.value) : null,
  };

  // Only cache complete-enough results, so a temporary failure isn't remembered for an hour
  if (data.profile && data.repos) writeCache(cacheKey, data);
  return data;
}

function mostCommon(list) {
  const counts = list.reduce((m, x) => m.set(x, (m.get(x) || 0) + 1), new Map());
  let best = null;
  for (const [k, v] of counts) if (!best || v > best[1]) best = [k, v];
  return best?.[0] ?? null;
}

const rtf = typeof Intl !== "undefined" ? new Intl.RelativeTimeFormat("en", { numeric: "auto" }) : null;

/** "3 hours ago", "yesterday", "2 months ago" */
export function timeAgo(iso) {
  const diff = (new Date(iso).getTime() - Date.now()) / 1000;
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
