import { TbGitCommit } from "react-icons/tb";
import { timeAgo } from "../../lib/github";

const FILLS = ["bg-lime", "bg-pink", "bg-yellow", "bg-mint"];

export default function CommitList({ commits }) {
  // Stable colour per repo, so the same repo always gets the same sticker
  const repoFill = new Map();
  commits.forEach((c) => {
    if (!repoFill.has(c.repo)) repoFill.set(c.repo, FILLS[repoFill.size % FILLS.length]);
  });

  return (
    <ol className="divide-y-2 divide-ink/10">
      {commits.map((c) => (
        <li key={c.repo + c.sha}>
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
                <span className={`sticker block max-w-full truncate !py-0.5 !text-[10px] !shadow-none ${repoFill.get(c.repo)}`}>{c.repo}</span>
                <span className="font-mono text-[11px] text-muted">
                  {c.sha} · <time dateTime={c.date}>{timeAgo(c.date)}</time>
                </span>
              </span>
            </span>
          </a>
        </li>
      ))}
    </ol>
  );
}
