/**
 * Tests for the GitHub data layer. Run with: npm test
 * Uses Node's built-in test runner with a fake `fetch` and `localStorage`; no network, no extra packages.
 */
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
  cacheKey,
  fetchGitHubData,
  isOwnCommit,
  loadGitHubData,
  mixCommits,
  readCachedGitHubData,
  resolveCommitSources,
  timeAgo,
} from "./github.js";

const USER = "PatilPratik16";
const baseConfig = {
  enabled: true,
  username: USER,
  excludeRepos: ["PatilPratik16"],
  repoCount: 4,
  commitRepos: [],
  commitSourceRepos: 3,
  commitsPerRepo: 5,
  commitCount: 6,
  heatmap: { enabled: true, minContributions: 40 },
  refreshMinutes: 3,
};

/* ---------- fakes ---------- */

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
};

let routes = [];
let calls = [];
globalThis.fetch = async (url) => {
  calls.push(url);
  const route = routes.find(([match]) => (typeof match === "string" ? url.includes(match) : match.test(url)));
  if (!route) return { ok: false, status: 404, json: async () => ({ message: "Not Found" }) };
  const [, handler] = route;
  const r = typeof handler === "function" ? await handler(url) : handler;
  if (r instanceof Error) throw r;
  return { ok: r.status ? r.status < 400 : true, status: r.status ?? 200, json: async () => r.body ?? r };
};

const iso = (minutesAgo) => new Date(Date.now() - minutesAgo * 60_000).toISOString();
const repo = (name, minutesAgo, extra = {}) => ({
  name,
  full_name: `${USER}/${name}`,
  html_url: `https://github.com/${USER}/${name}`,
  description: null,
  language: "JavaScript",
  stargazers_count: 0,
  pushed_at: iso(minutesAgo),
  fork: false,
  archived: false,
  ...extra,
});
let shaSeq = 0;
const commit = (message, minutesAgo, login = USER) => {
  const sha = (++shaSeq).toString(16).padStart(40, "a");
  return {
    sha,
    html_url: `https://github.com/x/y/commit/${sha}`,
    commit: { message, author: { date: iso(minutesAgo) }, committer: { date: iso(minutesAgo) } },
    author: login === null ? null : { login },
    committer: login === null ? null : { login },
  };
};
const profile = { login: USER, name: "Pratik Patil", html_url: `https://github.com/${USER}`, public_repos: 12, followers: 1 };
const contrib = { total: { lastYear: 8 }, contributions: [{ date: "2026-12-21", count: 1, level: 4 }] };

function standardRoutes({ repos, commitsByRepo }) {
  return [
    [/\/users\/[^/]+$/, profile],
    [/\/users\/[^/]+\/repos/, repos],
    ["jogruber", contrib],
    [
      /\/repos\/([^/]+\/[^/]+)\/commits/,
      (url) => {
        const full = url.match(/\/repos\/([^/]+\/[^/]+)\/commits/)[1];
        return commitsByRepo[full] ?? { status: 404, body: { message: "Not Found" } };
      },
    ],
  ];
}

beforeEach(() => {
  store.clear();
  routes = [];
  calls = [];
});

/* ---------- the reported bug ---------- */

test("two new commits in the same repo both appear, newest first", async () => {
  routes = standardRoutes({
    repos: [repo("pratik-portfolio", 1), repo("DSA-Sher", 600)],
    commitsByRepo: {
      [`${USER}/pratik-portfolio`]: [commit("Second commit", 1), commit("First commit", 3), commit("Old", 5000)],
      [`${USER}/DSA-Sher`]: [commit("DSA work", 600)],
    },
  });
  const d = await fetchGitHubData(baseConfig);
  assert.deepEqual(
    d.commits.slice(0, 3).map((c) => c.message),
    ["Second commit", "First commit", "DSA work"]
  );
  assert.equal(d.commits.filter((c) => c.repo === "pratik-portfolio").length, 3);
});

test("a cached result older than refreshMinutes is re-fetched, so new commits show up", async () => {
  routes = standardRoutes({
    repos: [repo("pratik-portfolio", 1)],
    commitsByRepo: { [`${USER}/pratik-portfolio`]: [commit("Before", 10)] },
  });
  await fetchGitHubData(baseConfig); // populates cache
  // age the cache past refreshMinutes
  const entry = JSON.parse(store.get(cacheKey(USER)));
  entry.t -= 4 * 60_000;
  store.set(cacheKey(USER), JSON.stringify(entry));

  routes = standardRoutes({
    repos: [repo("pratik-portfolio", 0)],
    commitsByRepo: { [`${USER}/pratik-portfolio`]: [commit("Just pushed", 0), commit("Before", 10)] },
  });
  const d = await loadGitHubData(baseConfig);
  assert.equal(d.commits[0].message, "Just pushed");
});

test("a fresh cache is served without any network request", async () => {
  routes = standardRoutes({ repos: [repo("a", 1)], commitsByRepo: { [`${USER}/a`]: [commit("x", 1)] } });
  await fetchGitHubData(baseConfig);
  calls = [];
  const d = await loadGitHubData(baseConfig);
  assert.equal(calls.length, 0);
  assert.equal(d.commits[0].message, "x");
});

test("commits whose short SHAs collide are both kept (dedupe uses the full SHA)", async () => {
  const a = commit("Commit A", 1);
  const b = commit("Commit B", 2);
  a.sha = "abc1234" + "1".repeat(33);
  b.sha = "abc1234" + "2".repeat(33);
  routes = standardRoutes({ repos: [repo("p", 1)], commitsByRepo: { [`${USER}/p`]: [a, b] } });
  const d = await fetchGitHubData(baseConfig);
  assert.deepEqual(d.commits.map((c) => c.message), ["Commit A", "Commit B"]);
  assert.equal(d.commits[0].sha, d.commits[1].sha); // same display SHA, different commits
});

test("the old v1 cache entry is removed", () => {
  store.set(`gh:v1:${USER}`, JSON.stringify({ t: Date.now(), data: {} }));
  readCachedGitHubData(USER);
  assert.equal(store.has(`gh:v1:${USER}`), false);
});

/* ---------- repo selection ---------- */

test("auto mode reads only the N most recently pushed repos", async () => {
  routes = standardRoutes({
    repos: [repo("r1", 1), repo("r2", 2), repo("r3", 3), repo("r4", 4)],
    commitsByRepo: Object.fromEntries(["r1", "r2", "r3", "r4"].map((n) => [`${USER}/${n}`, [commit(n, 1)]])),
  });
  const d = await fetchGitHubData(baseConfig);
  assert.deepEqual([...new Set(d.commits.map((c) => c.repo))].sort(), ["r1", "r2", "r3"]);
  assert.ok(!calls.some((u) => u.includes("/r4/commits")));
});

test("commitRepos pins specific repos (own name and owner/name), even if not recently pushed", async () => {
  routes = standardRoutes({
    repos: [repo("recent", 1), repo("old-favourite", 99999)],
    commitsByRepo: {
      [`${USER}/old-favourite`]: [commit("Pinned repo commit", 99999)],
      "some-org/team-project": [commit("Org contribution", 30)],
      [`${USER}/recent`]: [commit("Should not be read", 1)],
    },
  });
  const d = await fetchGitHubData({ ...baseConfig, commitRepos: ["old-favourite", "some-org/team-project"] });
  assert.deepEqual(
    d.commits.map((c) => c.repoFullName),
    ["some-org/team-project", `${USER}/old-favourite`]
  );
  assert.ok(!calls.some((u) => u.includes("/recent/commits")));
});

test("resolveCommitSources builds URLs for repos outside your account", () => {
  const s = resolveCommitSources({ ...baseConfig, commitRepos: ["  some-org/team  ", "", "mine"] }, []);
  assert.deepEqual(
    s.map((x) => [x.fullName, x.name, x.url]),
    [
      ["some-org/team", "team", "https://github.com/some-org/team"],
      [`${USER}/mine`, "mine", `https://github.com/${USER}/mine`],
    ]
  );
});

test("forks, archived repos and excludeRepos are skipped (case-insensitive)", async () => {
  routes = standardRoutes({
    repos: [repo("patilpratik16", 1), repo("forked", 2, { fork: true }), repo("dead", 3, { archived: true }), repo("real", 4)],
    commitsByRepo: { [`${USER}/real`]: [commit("ok", 4)] },
  });
  const d = await fetchGitHubData(baseConfig);
  assert.deepEqual(d.repos.map((r) => r.name), ["real"]);
  assert.deepEqual(d.commits.map((c) => c.repo), ["real"]);
});

test("mixCommits includes every repo even when one repo has all the newest commits", () => {
  const c = (repoFullName, id) => ({ repoFullName, id });
  const list = [c("busy", 1), c("busy", 2), c("busy", 3), c("busy", 4), c("busy", 5), c("b", 6), c("c", 7), c("d", 8)];
  assert.deepEqual(mixCommits(list, 6).map((x) => x.id), [1, 2, 3, 6, 7, 8]);
  assert.deepEqual(mixCommits(list, 2).map((x) => x.id), [1, 6]);
  assert.deepEqual(mixCommits(list.slice(0, 3), 6).map((x) => x.id), [1, 2, 3]);
});

test("repo cards match the commit feed's repos, ordered by latest commit", async () => {
  routes = standardRoutes({
    repos: [repo("r1", 1), repo("no-commits", 2), repo("r3", 3), repo("not-read", 4)],
    commitsByRepo: { [`${USER}/r1`]: [commit("older", 50)], [`${USER}/r3`]: [commit("newest", 3)], [`${USER}/no-commits`]: [] },
  });
  const d = await fetchGitHubData(baseConfig);
  assert.deepEqual(d.repos.map((r) => r.name), ["r3", "r1"]);
  assert.deepEqual(d.repos.map((r) => r.fullName), [...new Set(d.commits.map((c) => c.repoFullName))]);
});

test("if commits fail, cards follow the previous commits, or the latest pushed repos when there are none", async () => {
  routes = standardRoutes({ repos: [repo("a", 1), repo("b", 2)], commitsByRepo: { [`${USER}/b`]: [commit("x", 2)] } });
  const first = await fetchGitHubData(baseConfig);
  routes = standardRoutes({ repos: [repo("a", 1), repo("b", 2)], commitsByRepo: {} });
  assert.deepEqual((await fetchGitHubData(baseConfig, undefined, first)).repos.map((r) => r.name), ["b"]);
  assert.deepEqual((await fetchGitHubData(baseConfig)).repos.map((r) => r.name), ["a", "b"]);
});

/* ---------- authorship ---------- */

test("commits by other people are excluded; unlinked-email commits (author null) are kept", async () => {
  routes = standardRoutes({
    repos: [repo("collab", 1)],
    commitsByRepo: {
      [`${USER}/collab`]: [commit("Teammate", 1, "someone-else"), commit("Mine via work laptop", 2, null), commit("Mine", 3)],
    },
  });
  const d = await fetchGitHubData(baseConfig);
  assert.deepEqual(d.commits.map((c) => c.message), ["Mine via work laptop", "Mine"]);
});

test("isOwnCommit matches login case-insensitively and via committer", () => {
  assert.equal(isOwnCommit({ author: { login: "patilpratik16" } }, USER), true);
  assert.equal(isOwnCommit({ author: { login: "bot" }, committer: { login: USER } }, USER), true);
  assert.equal(isOwnCommit({ author: { login: "bot" }, committer: { login: "web-flow" } }, USER), false);
});

test("commitsPerRepo caps each repo, and is clamped to 1..30", async () => {
  const many = Array.from({ length: 12 }, (_, i) => commit(`c${i}`, i + 1));
  routes = standardRoutes({ repos: [repo("busy", 1)], commitsByRepo: { [`${USER}/busy`]: many } });
  assert.equal((await fetchGitHubData({ ...baseConfig, commitsPerRepo: 4 })).commits.length, 4);
  assert.equal((await fetchGitHubData({ ...baseConfig, commitsPerRepo: 0 })).commits.length, 1);
  assert.ok(calls.some((u) => u.includes("per_page=2")));
});

/* ---------- failures ---------- */

test("an empty repo (409) doesn't break the other repos' commits", async () => {
  routes = standardRoutes({
    repos: [repo("empty", 1), repo("full", 2)],
    commitsByRepo: { [`${USER}/empty`]: { status: 409, body: { message: "Git Repository is empty." } }, [`${USER}/full`]: [commit("ok", 2)] },
  });
  const d = await fetchGitHubData(baseConfig);
  assert.deepEqual(d.commits.map((c) => c.message), ["ok"]);
});

test("rate-limited (403) refresh keeps the previous data instead of blanking it", async () => {
  routes = standardRoutes({ repos: [repo("a", 1)], commitsByRepo: { [`${USER}/a`]: [commit("Cached commit", 1)] } });
  const first = await fetchGitHubData(baseConfig);
  routes = [[/api\.github\.com/, { status: 403, body: { message: "API rate limit exceeded" } }], ["jogruber", contrib]];
  const d = await fetchGitHubData(baseConfig, undefined, first);
  assert.equal(d.commits[0].message, "Cached commit");
  assert.equal(d.profile.login, USER);
  // and the failed refresh must not overwrite the good cache
  assert.equal(readCachedGitHubData(USER).data.commits[0].message, "Cached commit");
});

test("total failure with no cache returns nulls (UI shows the fallback), never throws", async () => {
  routes = [[/./, new TypeError("Failed to fetch")]];
  const d = await fetchGitHubData(baseConfig);
  assert.deepEqual(d, { profile: null, repos: null, topLanguage: null, commits: null, contributions: null });
});

test("unknown username (404) degrades the same way", async () => {
  routes = [];
  const d = await fetchGitHubData({ ...baseConfig, username: "no-such-user-xyz" });
  assert.equal(d.profile, null);
  assert.equal(d.commits, null);
});

test("an already-aborted signal resolves without throwing", async () => {
  routes = standardRoutes({ repos: [repo("a", 1)], commitsByRepo: {} });
  const ac = new AbortController();
  ac.abort();
  await assert.doesNotReject(fetchGitHubData(baseConfig, ac.signal));
});

test("corrupt or ancient cache entries are ignored", () => {
  store.set(cacheKey(USER), "{not json");
  assert.equal(readCachedGitHubData(USER), null);
  store.set(cacheKey(USER), JSON.stringify({ t: Date.now() - 8 * 24 * 3600_000, data: { profile: {} } }));
  assert.equal(readCachedGitHubData(USER), null);
});

test("blocked localStorage (privacy mode) doesn't break fetching", async () => {
  const saved = globalThis.localStorage;
  globalThis.localStorage = {
    getItem() {
      throw new Error("SecurityError");
    },
    setItem() {
      throw new Error("SecurityError");
    },
  };
  try {
    routes = standardRoutes({ repos: [repo("a", 1)], commitsByRepo: { [`${USER}/a`]: [commit("works", 1)] } });
    const d = await loadGitHubData(baseConfig);
    assert.equal(d.commits[0].message, "works");
  } finally {
    globalThis.localStorage = saved;
  }
});

/* ---------- formatting ---------- */

test("multi-line and empty commit messages", async () => {
  routes = standardRoutes({
    repos: [repo("a", 1)],
    commitsByRepo: { [`${USER}/a`]: [commit("Title line\n\nLong body text", 1), commit("", 2)] },
  });
  const d = await fetchGitHubData(baseConfig);
  assert.deepEqual(d.commits.map((c) => c.message), ["Title line", ""]);
});

test("timeAgo: recent, future (clock skew) and invalid dates", () => {
  assert.equal(timeAgo(iso(0)), "just now");
  assert.equal(timeAgo(new Date(Date.now() + 5 * 60_000).toISOString()), "just now");
  assert.equal(timeAgo(iso(3)), "3 minutes ago");
  assert.equal(timeAgo(iso(60 * 5)), "5 hours ago");
  assert.equal(timeAgo("not-a-date"), "");
});
