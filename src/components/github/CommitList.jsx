import { useMemo, useState } from "react";
import { TbArrowUpRight, TbGitCommit } from "react-icons/tb";
import { mixCommits, timeAgo } from "../../lib/github";

const FILLS = ["bg-lime", "bg-pink", "bg-yellow", "bg-mint", "bg-orange"];
const ALL = "__all__";

/**
 * Latest commits with repo-wise tabs.
 * "All" shows `limit` recent commits with every repo represented; a repo tab shows every fetched commit for that repo.
 */
export default function CommitList({ commits, limit = 6 }) {
  const [selected, setSelected] = useState(ALL);

  // Repos ordered by their most recent commit; stable colour per repo
  const repos = useMemo(() => {
    const map = new Map();
    for (const c of commits) {
      if (!map.has(c.repoFullName)) {
        map.set(c.repoFullName, { fullName: c.repoFullName, name: c.repo, count: 0, fill: FILLS[map.size % FILLS.length] });
      }
      map.get(c.repoFullName).count += 1;
    }
    return [...map.values()];
  }, [commits]);

  // If a refresh removes the selected repo, fall back to "All"
  const active = selected !== ALL && repos.some((r) => r.fullName === selected) ? selected : ALL;
  const visible = active === ALL ? mixCommits(commits, limit) : commits.filter((c) => c.repoFullName === active);
  const fillFor = (fullName) => repos.find((r) => r.fullName === fullName)?.fill || FILLS[0];
  const activeRepo = repos.find((r) => r.fullName === active);

  return (
    <div>
      {repos.length > 1 && (
        <div role="tablist" aria-label="Filter commits by repository" className="-mx-1 mb-4 flex flex-wrap gap-2 px-1">
          {[{ fullName: ALL, name: "All", count: commits.length }, ...repos].map((r) => {
            const isActive = active === r.fullName;
            return (
              <button
                key={r.fullName}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setSelected(r.fullName)}
                title={r.fullName === ALL ? "All repositories" : r.fullName}
                className={`max-w-full truncate rounded-md border-2 border-ink px-2.5 py-1 font-mono text-[10px] font-bold uppercase transition-colors ${
                  isActive ? "bg-inverse text-on-inverse" : "bg-paper-2 text-ink hover:bg-yellow"
                }`}
              >
                {r.name} <span className="opacity-70">{r.count}</span>
              </button>
            );
          })}
        </div>
      )}

      <ol className="divide-y-2 divide-ink/10" role={repos.length > 1 ? "tabpanel" : undefined}>
        {visible.map((c) => (
          <li key={c.repoFullName + (c.id || c.sha)}>
            <a
              href={c.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-start gap-3 py-3.5 first:pt-0"
            >
              <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-md border-2 border-ink bg-paper-2 text-ink">
                <TbGitCommit aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium text-ink group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4">
                  {c.message || "(no message)"}
                </span>
                <span className="mt-1.5 flex min-w-0 flex-wrap items-center gap-2">
                  <span className={`sticker block max-w-full truncate !py-0.5 !text-[10px] !shadow-none ${fillFor(c.repoFullName)}`}>
                    {c.repo}
                  </span>
                  <span className="font-mono text-[11px] text-muted">
                    {c.sha} · <time dateTime={c.date}>{timeAgo(c.date)}</time>
                  </span>
                </span>
              </span>
            </a>
          </li>
        ))}
      </ol>

      {activeRepo && (
        <a
          href={`https://github.com/${activeRepo.fullName}/commits`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex items-center gap-1 font-mono text-[11px] font-bold uppercase text-ink underline decoration-2 underline-offset-4 hover:decoration-violet"
        >
          All commits in {activeRepo.name} <TbArrowUpRight aria-hidden="true" />
        </a>
      )}
    </div>
  );
}
