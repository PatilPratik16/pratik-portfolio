import { TbArrowUpRight, TbStar } from "react-icons/tb";
import { timeAgo } from "../../lib/github";

const TOP_FILLS = ["bg-lime", "bg-pink", "bg-yellow", "bg-mint"];

export default function RepoGrid({ repos }) {
  return (
    <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2">
      {repos.map((r, i) => (
        <li key={r.fullName} className="min-w-0">
          <a
            href={r.url}
            target="_blank"
            rel="noopener noreferrer"
            className="card press flex h-full flex-col overflow-hidden"
          >
            <span aria-hidden="true" className={`h-2.5 border-b-2 border-ink ${TOP_FILLS[i % TOP_FILLS.length]}`} />
            <span className="flex flex-1 flex-col p-5">
              <span className="flex items-start justify-between gap-3">
                <span className="min-w-0 break-words font-display text-base font-extrabold uppercase tracking-tight text-ink">
                  {r.name}
                </span>
                <TbArrowUpRight aria-hidden="true" className="mt-0.5 shrink-0 text-ink" />
              </span>
              <span className="mt-2 line-clamp-2 flex-1 text-sm text-ink-soft">
                {r.description || "No description yet."}
              </span>
              <span className="mt-4 flex flex-wrap items-center gap-3 font-mono text-[11px] font-bold uppercase text-ink">
                {r.language && (
                  <span className="flex items-center gap-1.5">
                    <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full border-2 border-ink bg-violet" />
                    {r.language}
                  </span>
                )}
                <span className="flex items-center gap-1">
                  <TbStar aria-hidden="true" /> {r.stars}
                  <span className="sr-only">stars</span>
                </span>
                <span className="font-normal normal-case text-muted">Updated {timeAgo(r.pushedAt)}</span>
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
