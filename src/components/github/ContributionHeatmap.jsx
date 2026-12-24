import { useEffect, useMemo, useRef } from "react";

// Full literal class strings so Tailwind can detect them (level 0 → 4)
const LEVELS = ["bg-ink/5 dark:bg-ink/10", "bg-mint", "bg-lime", "bg-violet", "bg-ink"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const utc = (iso) => new Date(`${iso}T00:00:00Z`);

/** GitHub-style contribution calendar: 7 rows (Sun–Sat) × ~53 week columns. */
export default function ContributionHeatmap({ days, total }) {
  const scrollRef = useRef(null);

  const { columns, monthLabels } = useMemo(() => {
    const sorted = [...days].sort((a, b) => (a.date < b.date ? -1 : 1));
    if (!sorted.length) return { columns: [], monthLabels: [] };
    const pad = utc(sorted[0].date).getUTCDay();
    const cells = [...Array(pad).fill(null), ...sorted];
    const cols = [];
    for (let i = 0; i < cells.length; i += 7) cols.push(cells.slice(i, i + 7));
    const labels = cols.map((col, i) => {
      const first = col.find(Boolean);
      if (!first) return "";
      const d = utc(first.date);
      return d.getUTCDate() <= 7 && i > 0 ? MONTHS[d.getUTCMonth()] : "";
    });
    return { columns: cols, monthLabels: labels };
  }, [days]);

  // On narrow screens the grid scrolls inside its card; start at the most recent weeks
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [columns]);

  return (
    <figure>
      <div ref={scrollRef} data-lenis-prevent-horizontal className="overflow-x-auto pb-2">
        <div
          className="mx-auto w-max"
          role="img"
          aria-label={`${total} GitHub contributions in the last year`}
        >
          <div aria-hidden="true" className="mb-1.5 flex gap-[3px] font-mono text-[10px] text-muted">
            {monthLabels.map((m, i) => (
              <span key={i} className="relative w-[11px] whitespace-nowrap">
                {m}
              </span>
            ))}
          </div>
          <div aria-hidden="true" className="flex gap-[3px]">
            {columns.map((col, ci) => (
              <div key={ci} className="flex flex-col gap-[3px]">
                {Array.from({ length: 7 }, (_, ri) => {
                  const day = col[ri];
                  if (!day) return <span key={ri} className="h-[11px] w-[11px]" />;
                  return (
                    <span
                      key={ri}
                      title={`${day.count} contribution${day.count === 1 ? "" : "s"} on ${day.date}`}
                      className={`h-[11px] w-[11px] rounded-[2px] border border-ink/15 ${LEVELS[day.level] || LEVELS[0]}`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
      <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-3 font-mono text-[11px] uppercase text-muted">
        <span>
          <strong className="text-ink">{total}</strong> contributions in the last year
        </span>
        <span aria-hidden="true" className="flex items-center gap-1">
          Less
          {LEVELS.map((c) => (
            <span key={c} className={`h-[11px] w-[11px] rounded-[2px] border border-ink/15 ${c}`} />
          ))}
          More
        </span>
      </figcaption>
    </figure>
  );
}
