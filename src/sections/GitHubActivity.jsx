import { TbArrowUpRight, TbBrandGithub, TbCode, TbFolders, TbRefresh, TbUsers } from "react-icons/tb";
import SectionHeading from "../components/ui/SectionHeading";
import Reveal from "../components/ui/Reveal";
import ContributionHeatmap from "../components/github/ContributionHeatmap";
import CommitList from "../components/github/CommitList";
import RepoGrid from "../components/github/RepoGrid";
import useGitHub from "../hooks/useGitHub";
import { github } from "../data/portfolio";
import { timeAgo } from "../lib/github";

const profileUrl = `https://github.com/${github.username}`;

function FollowButton({ className = "" }) {
  return (
    <a
      href={profileUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={`press inline-flex items-center gap-2 rounded-lg border-[2.5px] border-ink bg-inverse px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-wide text-on-inverse shadow-brutal ${className}`}
    >
      <TbBrandGithub aria-hidden="true" className="text-base" /> Follow on GitHub
      <TbArrowUpRight aria-hidden="true" />
    </a>
  );
}

function Skeleton() {
  return (
    <div aria-hidden="true" className="grid animate-pulse grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div className="card h-80 bg-ink/5" />
      <div className="grid gap-5 sm:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="card h-36 bg-ink/5" />
        ))}
      </div>
    </div>
  );
}

function Fallback() {
  return (
    <div className="card flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
      <p className="text-ink-soft">
        Live GitHub activity couldn&apos;t load right now. You can still browse everything on my profile.
      </p>
      <FollowButton className="shrink-0" />
    </div>
  );
}

export default function GitHubActivity() {
  const { ref, status, data, updatedAt, refreshing, refresh } = useGitHub(github);

  if (!github.enabled) return null;

  const showHeatmap =
    github.heatmap?.enabled &&
    data?.contributions?.days?.length > 0 &&
    data.contributions.total >= github.heatmap.minContributions;

  const stats = data
    ? [
        data.profile && { icon: TbFolders, label: "Public repos", value: data.profile.publicRepos, fill: "bg-lime" },
        data.profile && { icon: TbUsers, label: "Followers", value: data.profile.followers, fill: "bg-pink" },
        data.topLanguage && { icon: TbCode, label: "Top language", value: data.topLanguage, fill: "bg-yellow" },
      ].filter(Boolean)
    : [];

  return (
    <section id="github" ref={ref} className="pb-24 sm:pb-32">
      <div className="container-x">
        <SectionHeading
          index="05"
          eyebrow="Open source"
          title="Live from GitHub."
          description="What I've been pushing lately, pulled straight from GitHub's API. Client work lives in private repos, so this shows my personal projects."
        />

        <div aria-live="polite" aria-busy={status === "loading" || status === "idle"}>
          {(status === "idle" || status === "loading") && <Skeleton />}
          {status === "error" && <Fallback />}

          {status === "ready" && (
            <div className="space-y-6">
              <Reveal className="flex flex-wrap items-center justify-between gap-4">
                <ul className="flex flex-wrap gap-3">
                  {stats.map(({ icon: Icon, label, value, fill }) => (
                    <li key={label} className={`brutal-sm flex items-center gap-2.5 rounded-md px-3 py-2 ${fill}`}>
                      <Icon aria-hidden="true" className="text-ink" />
                      <span className="font-mono text-[11px] font-bold uppercase text-ink">{label}</span>
                      <span className="font-display text-lg font-black text-ink">{value}</span>
                    </li>
                  ))}
                </ul>
                <FollowButton />
              </Reveal>

              {showHeatmap && (
                <Reveal>
                  <div className="card p-5 sm:p-6">
                    <ContributionHeatmap days={data.contributions.days} total={data.contributions.total} />
                  </div>
                </Reveal>
              )}

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
                <Reveal className="min-w-0">
                  <div className="card h-full p-5 sm:p-6">
                    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                      <h3 className="sticker bg-yellow">Latest commits</h3>
                      <button
                        type="button"
                        onClick={refresh}
                        disabled={refreshing}
                        className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase text-muted hover:text-ink disabled:cursor-wait"
                        aria-label="Refresh GitHub activity"
                      >
                        <TbRefresh aria-hidden="true" className={refreshing ? "animate-spin" : ""} />
                        {refreshing ? "Updating…" : updatedAt ? `Updated ${timeAgo(new Date(updatedAt).toISOString())}` : "Refresh"}
                      </button>
                    </div>
                    {data.commits?.length ? (
                      <CommitList commits={data.commits} limit={github.commitCount} />
                    ) : (
                      <p className="text-sm text-ink-soft">No recent public commits to show.</p>
                    )}
                  </div>
                </Reveal>
                <Reveal delay={0.08} className="min-w-0">
                  <div>
                    <h3 className="sticker mb-5 bg-mint">Recently pushed</h3>
                    {data.repos?.length ? (
                      <RepoGrid repos={data.repos} />
                    ) : (
                      <p className="text-sm text-ink-soft">No public repositories yet.</p>
                    )}
                  </div>
                </Reveal>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
