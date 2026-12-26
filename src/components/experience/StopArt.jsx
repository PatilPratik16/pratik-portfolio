/** Little two-colour drawings for the stops on the experience road map. */
const ART = {
  laptop: (
    <>
      <rect x="14" y="6" width="52" height="36" rx="4" className="fill-orange" />
      <path d="M4 50L12 42H68L76 50Z" className="fill-ink" />
      <path d="M32 17L25 24L32 31M48 17L55 24L48 31M43 14L37 34" fill="none" stroke="#111" strokeWidth="3.5" />
    </>
  ),
  server: (
    <>
      <rect x="16" y="4" width="48" height="14" rx="3" className="fill-orange" />
      <rect x="16" y="20" width="48" height="14" rx="3" className="fill-ink" />
      <rect x="16" y="36" width="48" height="14" rx="3" className="fill-orange" />
      <path d="M36 11H56M36 43H56" stroke="#111" strokeWidth="3" />
      <path d="M36 27H56" className="stroke-paper" strokeWidth="3" />
      <g stroke="none">
        <circle cx="25" cy="11" r="3" fill="#111" />
        <circle cx="25" cy="27" r="3" className="fill-paper" />
        <circle cx="25" cy="43" r="3" fill="#111" />
      </g>
    </>
  ),
  sprout: (
    <>
      <path d="M40 34V16" fill="none" strokeWidth="3.5" />
      <path d="M40 22C40 10 30 5 18 6C18 17 27 23 40 22Z" className="fill-orange" />
      <path d="M40 17C41 6 50 1 62 3C61 13 53 19 40 17Z" className="fill-ink" />
      <path d="M24 34H56L52 51H28Z" className="fill-orange" />
      <path d="M21 33H59" strokeWidth="5" />
    </>
  ),
  flag: (
    <>
      <path d="M26 4V51" fill="none" strokeWidth="4" />
      <path d="M27 6H60L52 17L60 28H27Z" className="fill-orange" />
    </>
  ),
};

export default function StopArt({ name, className = "" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 80 54"
      className={`stroke-ink ${className}`}
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {ART[name] ?? ART.flag}
    </svg>
  );
}
