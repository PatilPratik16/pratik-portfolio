/** Chapter stickers. Each one opens (or re-seeks) the theater at its timestamp. */
export default function ChapterList({ chapters, onSelect, activeStart = null, className = "", label = "Chapters" }) {
  if (!chapters.length) return null;
  return (
    <nav aria-label={label} className={className}>
      <ul className="iv-chapters flex flex-wrap gap-3">
        {chapters.map((c) => {
          const active = activeStart === c.start;
          return (
            <li key={`${c.start}-${c.label}`} className="max-w-full">
              <button
                type="button"
                onClick={() => onSelect(c.start)}
                aria-current={active ? "true" : undefined}
                className={`sticker press max-w-full text-left ${active ? "bg-lime" : "bg-paper-2"}`}
              >
                <span className="tabular-nums">{c.time}</span>
                <span aria-hidden="true">·</span>
                <span className="normal-case">{c.label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
