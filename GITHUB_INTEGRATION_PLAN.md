# GitHub Activity Integration: Phased Plan & Prompts

Adds a live **"06 / Open source · Live from GitHub"** section to the portfolio: stats stickers, a contribution heatmap, a latest-commits feed and recently pushed repos. Everything is fetched in the visitor's browser from public APIs, so it needs **no token, no server and no new npm package**.

**Status:** Phases 0–5 merged to `main`. Phase 6 (bug fix) is on branch `fix/github-commits-repo-wise`.

---

## Facts this plan is built on (verified 22 Dec 2026)

| Fact | Consequence |
|---|---|
| `api.github.com` and `github-contributions-api.jogruber.de` both send `Access-Control-Allow-Origin: *` | Can be called straight from the browser |
| GitHub's **events API no longer includes commit messages** (`PushEvent.payload` has only `head`/`before`) | Commits come from `/repos/{owner}/{repo}/commits?author=…` for the most recently pushed repos instead |
| Unauthenticated limit: **60 requests/hour per visitor IP** | One full load = 5 GitHub calls + 1 heatmap call. Stale-while-revalidate cache (see Phase 6); ETag revalidation means unchanged data returns 304, which doesn't count |
| Last-year contributions for `PatilPratik16`: **8** | The heatmap **hides itself** below `github.heatmap.minContributions` (40) and appears automatically once activity grows |
| Client work (Ciphernutz) is in private repos | It can't be listed. Enabling *"Include private contributions on my profile"* in GitHub makes it **count** in the heatmap without exposing repo names |

---

## Shared guardrails (paste at the top of every phase prompt)

```text
You are working in an existing React 19 + Vite 6 + Tailwind CSS v4 + GSAP + Framer Motion portfolio with a
neo-brutalist theme. The site works and must keep working exactly as it does now.

HARD RULES
1. Work only on the git branch `feature/github-activity`. Never commit to `main`. Never push.
2. Additive changes only. Do NOT modify any existing component, hook, style, route or logic except the exact
   edits this phase explicitly allows. Do not rename, move or delete existing files.
3. No new npm dependencies. No API tokens or secrets in code. Only these endpoints:
   - https://api.github.com/users/{user}
   - https://api.github.com/users/{user}/repos?sort=pushed&per_page=30&type=owner
   - https://api.github.com/repos/{owner}/{repo}/commits?per_page=5&author={user}
   - https://github-contributions-api.jogruber.de/v4/{user}?y=last
4. Reuse the existing design system only: tokens and classes from src/index.css (bg-paper, bg-paper-2, text-ink,
   text-ink-soft, text-muted, bg-lime/pink/yellow/mint/violet, `card`, `brutal-sm`, `sticker`, `press`,
   shadow-brutal*), plus existing components (SectionHeading, Reveal). Write Tailwind classes as full literal strings
   (no string concatenation of class names). No Math.random() in styling.
5. Accessibility: decorative elements get aria-hidden="true"; external links get target="_blank"
   rel="noopener noreferrer"; text meets WCAG AA; nothing animates beyond what Reveal already does (it already
   respects prefers-reduced-motion).
6. Resilience: the section must never throw, never show raw errors and never block the rest of the page. Every
   network failure, timeout, rate limit (403) or empty response degrades to a friendly fallback.
7. Mobile: no element may be wider than the viewport at 320–1920px. Grid/flex children that contain long text need
   `min-w-0`; single-column grids use `grid-cols-1`.
8. Finish every phase with: `npm run lint` (0 errors) and `npm run build` (success). Report what you changed.
```

---

## Phase 0: Branch & baseline
**Goal:** isolate the work and prove the starting point is green.
**Files:** none.

```text
[paste shared guardrails]

PHASE 0 — Branch & baseline
1. Run `git status`. If there are uncommitted changes, stop and report them; do not stash or discard anything.
2. Create and switch to the branch: `git switch -c feature/github-activity`.
3. Run `npm run lint` and `npm run build`; both must pass before continuing. Report the results.
Do not change any file in this phase.
```

---

## Phase 1: Config + data layer (no UI)
**Goal:** one config object and a pure, framework-free data module.
**Allowed edits:** append a new `github` export to `src/data/portfolio.js`; create `src/lib/github.js`.

```text
[paste shared guardrails]

PHASE 1 — Config + data layer
A) Append (do not modify existing exports) to src/data/portfolio.js:
   export const github = {
     enabled: true, username: "PatilPratik16", excludeRepos: ["PatilPratik16"],
     repoCount: 4, commitSourceRepos: 3, commitCount: 6,
     heatmap: { enabled: true, minContributions: 40 },
     cacheMinutes: 60,
   };
   Document each field with a short comment.

B) Create src/lib/github.js (plain JS, no React) exporting:
   - loadGitHubData(config, signal) -> Promise<{ profile, repos, topLanguage, commits, contributions }>
     * fetchJSON helper: 8s timeout via AbortController, also aborts when the caller's `signal` aborts,
       sends `Accept: application/vnd.github+json` to api.github.com, throws an Error with `.status` on !ok.
     * Read a localStorage cache first: key `gh:v1:{username}`, value { t, data }, valid for cacheMinutes.
       Wrap every localStorage access in try/catch (it can be blocked or full).
     * Fetch profile, repos and contributions in parallel with Promise.allSettled.
     * Repos: drop forks, archived and excludeRepos (case-insensitive); normalise to
       { name, fullName, url, description, language, stars, pushedAt }.
     * Commits: for the first `commitSourceRepos` repos, fetch commits filtered by author (allSettled), normalise to
       { sha (7 chars), message (first line), date, url, repo }, merge, sort newest first, take `commitCount`.
     * Contributions: normalise to { total: res.total.lastYear, days: res.contributions } (days = {date,count,level}).
     * topLanguage = most frequent repo language.
     * Each field is data or null; partial failures never throw. Only cache when profile AND repos succeeded.
   - timeAgo(iso) -> "3 hours ago" using Intl.RelativeTimeFormat, with a toLocaleDateString fallback.

C) Verify the module in Node 22 (it has fetch):
   node -e "Promise.all([import('./src/lib/github.js'),import('./src/data/portfolio.js')]).then(async([g,d])=>console.log(await g.loadGitHubData(d.github)))"
   Confirm real data comes back and that an already-aborted signal resolves without throwing.
Do not touch any component in this phase.
```

---

## Phase 2: Hook with lazy loading
**Goal:** React state for the section, fetching only when the section is about to be seen.
**Allowed edits:** create `src/hooks/useGitHub.js`.

```text
[paste shared guardrails]

PHASE 2 — useGitHub hook
Create src/hooks/useGitHub.js exporting default useGitHub(config) that returns { ref, status, data }:
- status: "idle" | "loading" | "ready" | "error".
- Attach `ref` to the section. Use an IntersectionObserver (rootMargin "400px 0px") to flip a `visible` flag once,
  then disconnect. If IntersectionObserver is unavailable, treat as visible immediately.
- When visible and config.enabled, call loadGitHubData(config, controller.signal). On unmount, abort.
  Ignore results after abort (React StrictMode mounts twice in dev; this must not cause errors or double state).
- status "ready" if any of profile / repos / commits has data, otherwise "error". Rejections -> "error".
- If config.enabled is false, do nothing (no observer, no requests).
Hooks must be called unconditionally (rules-of-hooks); lint must pass.
```

---

## Phase 3: Presentational components
**Goal:** three stateless components that only render props.
**Allowed edits:** create `src/components/github/ContributionHeatmap.jsx`, `CommitList.jsx`, `RepoGrid.jsx`.

```text
[paste shared guardrails]

PHASE 3 — UI components (props in, markup out; no fetching, no global state)
1) ContributionHeatmap({ days, total })
   - GitHub-style grid: 7 rows (Sun..Sat) × week columns. Sort days ascending; prepend N empty cells where
     N = UTC weekday of the first date (parse "YYYY-MM-DD" as `${d}T00:00:00Z` to avoid timezone shifts).
   - 11px squares, 3px gaps, rounded-[2px], border-ink/15. Level classes as a literal array:
     ["bg-ink/5","bg-mint","bg-lime","bg-violet","bg-ink"].
   - Month labels above columns whose first day is in the first 7 days of a month (skip column 0).
   - Wrap in `overflow-x-auto` (scrolls inside its card, never the page); inner `mx-auto w-max`; on mount scroll to
     the end so the most recent weeks are visible on phones.
   - role="img" with aria-label "{total} GitHub contributions in the last year"; cells get a `title` tooltip.
   - Caption: "{total} contributions in the last year" + Less/More legend.
2) CommitList({ commits })
   - Ordered list; each row is one external link to the commit: commit icon chip, first line of the message
     (`truncate`), repo name as a small `sticker` (stable fill per repo from ["bg-lime","bg-pink","bg-yellow","bg-mint"],
     `block max-w-full truncate`), short sha and <time dateTime> with timeAgo().
3) RepoGrid({ repos })
   - `grid grid-cols-1 sm:grid-cols-2`, each <li className="min-w-0"> holds a `card press` link with a coloured top
     band, repo name (font-display extrabold uppercase, `min-w-0 break-words` so long hyphenated names wrap at
     hyphens), 2-line clamped description (fallback "No description yet."), language dot, stars (with sr-only
     "stars"), "Updated {timeAgo}".
Do not import these anywhere yet.
```

---

## Phase 4: Section + integration
**Goal:** compose the section and add it to the page with minimal edits to existing files.
**Allowed edits:** create `src/sections/GitHubActivity.jsx`; in `src/pages/Home.jsx` add one import and one `<GitHubActivity />` line after `<Education />`; in `src/sections/Contact.jsx` change only `index="06"` to `index="07"`.

```text
[paste shared guardrails]

PHASE 4 — GitHubActivity section
Create src/sections/GitHubActivity.jsx:
- const { ref, status, data } = useGitHub(github) at the top (before any early return); if !github.enabled return null.
- <section id="github" ref={ref} className="pb-24 sm:pb-32"> inside `container-x`, starting with
  <SectionHeading index="06" eyebrow="Open source" title="Live from GitHub." description="…client work lives in
  private repos, so this shows my personal projects." />
- Wrapper with aria-live="polite" and aria-busy while idle/loading.
- idle/loading: skeleton (pulsing `card bg-ink/5` blocks in the same grid shape, aria-hidden).
- error: one `card` with a friendly sentence + "Follow on GitHub" button. Never show error details.
- ready:
  * Row: stat stickers (Public repos / Followers / Top language, fills lime/pink/yellow, only those with data) and a
    "Follow on GitHub" button (bg-ink text-white, border-ink, shadow-brutal, press) linking to the profile.
  * Heatmap card, ONLY if heatmap.enabled && days.length && total >= heatmap.minContributions.
  * Grid `grid-cols-1 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]`, children wrapped in <Reveal className="min-w-0">:
    left card "Latest commits" (sticker heading) + CommitList; right "Recently pushed" sticker + RepoGrid.
    Empty states: "No recent public commits to show." / "No public repositories yet."
Integration (the ONLY edits to existing files):
- src/pages/Home.jsx: import GitHubActivity and render it between <Education /> and <Contact />.
- src/sections/Contact.jsx: index="06" -> index="07".
Do NOT add a navbar link (keeps the navbar unchanged); mention it as optional in your report.
```

---

## Phase 5: Verification & local commit
**Goal:** prove nothing else changed or broke, then commit locally.

```text
[paste shared guardrails]

PHASE 5 — Verify and commit (no push)
1. `npm run lint` -> 0 errors; `npm run build` -> success.
2. `git diff main --stat` must show changes ONLY in: src/data/portfolio.js (appended export), src/pages/Home.jsx
   (+2 lines), src/sections/Contact.jsx (1 line), plus the new files. Anything else -> revert it.
3. `npm run preview`, then check in a browser (or headless Chrome via DevTools protocol):
   a) Network: zero GitHub requests before scrolling near the section; ≤ 6 after; zero on reload within 60 min (cache).
   b) Live data renders: stats, commits, repos; heatmap hidden while total < minContributions.
   c) Heatmap path: inject a localStorage `gh:v1:PatilPratik16` payload with total ≥ 40 and 366 days, reload, confirm
      the grid renders and is scrollable inside its card on a 390px viewport.
   d) Failure path: block *api.github.com* and *jogruber* -> fallback card with Follow button, no console errors.
   e) At 390px and 1440px: no element's right edge exceeds the viewport; long repo names wrap.
   f) Rest of site unchanged: hero animation, experience rail, project filters, contact form, /work/:slug, 404.
4. Commit on feature/github-activity with a descriptive message. Do NOT push. Report the commit hash.
```

---

## Phase 6: Fresh commits, repo-wise tabs & tests (bug fix)
**Reported bug:** "I made two commits in one repo and they don't appear."
**Root causes found:**
1. Commits were de-duplicated by their **7-character short SHA**, so two different commits sharing a prefix collapsed into one.
2. The **60-minute cache** kept showing the old result after a push.
3. Only the 3 most recently pushed repos were read, with no way to pin a repo.
4. `?author=` filtering dropped commits made with an email not linked to the GitHub account.

**Fix (branch `fix/github-commits-repo-wise`):** dedupe by full SHA; stale-while-revalidate cache (`refreshMinutes: 3`, re-check on tab focus, manual Refresh with 15s cooldown, `cache: "no-cache"` for ETag/304 revalidation, last good data kept on failure, old `gh:v1` cache removed); `commitRepos` to pin repos (`"name"` or `"owner/name"`); `commitsPerRepo`; ownership check that keeps unlinked-email commits but drops other people's; repo tabs ("All" + one per repo, with a link to that repo's full history); 21 automated tests (`npm test`, Node's built-in runner, mocked fetch/localStorage).

```text
[paste shared guardrails]

PHASE 6 — Fresh, repo-wise commit feed
Allowed edits: src/lib/github.js, src/hooks/useGitHub.js, src/components/github/CommitList.jsx,
src/sections/GitHubActivity.jsx (refresh control + limit prop only), the `github` export in src/data/portfolio.js,
package.json "test" script, new src/lib/github.test.js.
1. Normalised commits carry `id` (full SHA); dedupe and React keys use it. `sha` (7 chars) is display-only.
2. Data layer: readCachedGitHubData(username) (ignore >7 days or corrupt), fetchGitHubData(config, signal, previous)
   always hits the network with fetch(..., { cache: "no-cache" }), fills failed fields from `previous`, caches only when
   profile AND repos succeeded. Cache key `gh:v2:{username lowercased}`; delete `gh:v1:{username}`.
3. Commit sources: config.commitRepos (["name" | "owner/name"]) if non-empty, else top `commitSourceRepos` pushed repos.
   Fetch `/commits?per_page={commitsPerRepo*2}` without ?author, keep commits where author/committer login matches
   (case-insensitive) or author is null, cap at commitsPerRepo (clamped 1..30). Merge + sort newest first (no global cap).
4. Hook: paint cache instantly, revalidate when older than refreshMinutes, on visibilitychange/focus, and via refresh()
   (15s cooldown, one batch in flight). On failure keep current data. Expose { status, data, updatedAt, refreshing, refresh }.
5. CommitList({ commits, limit }): tabs "All {n}" + one per repo ordered by latest commit (only when >1 repo);
   All = newest `limit`; repo tab = all that repo's commits + "All commits in {repo}" link to /{owner}/{repo}/commits.
6. Tests with node:test covering: same-repo multiple commits, short-SHA collision, stale vs fresh cache, auto vs pinned
   repos, owner/name repos, forks/archived/excluded, other authors vs unlinked email, per-repo cap & clamp, empty repo 409,
   rate limit 403 keeps previous data, total failure, 404 user, aborted signal, corrupt cache, blocked localStorage,
   multi-line/empty messages, timeAgo edge cases. `npm test`, lint and build must pass.
7. Browser-check with CDP Fetch interception (mocked responses) so verification doesn't burn the 60/hour quota.
```

## After merging (optional follow-ups)
- **Turn on private contributions** in GitHub so the heatmap reflects your Ciphernutz work, or lower `minContributions`.
- **Add a navbar link:** append `{ id: "github", label: "GitHub" }` to `navLinks` in `src/data/portfolio.js` (one line).
- **Add descriptions to your GitHub repos.** The cards show "No description yet." until you do.
- **Turn it off any time:** set `github.enabled = false`. No requests are made and the section disappears.
- **Merge when happy:** `git switch main && git merge feature/github-activity && git push`.
