/**
 * The little character who walks the experience road, feet at the element's top-left corner.
 * sections/Experience.jsx moves it and swings its legs. It has its own layer, apart from the road's SVG, so walking
 * never repaints the road.
 */
export default function Traveller({ ref, scale }) {
  return (
    <div ref={ref} aria-hidden="true" className="pointer-events-none absolute left-0 top-0 h-0 w-0 will-change-transform">
      <svg
        viewBox="-24 -50 48 54"
        width={48 * scale}
        height={54 * scale}
        className="absolute max-w-none"
        style={{ left: -24 * scale, top: -50 * scale }}
        stroke="#111"
        strokeWidth="2.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <g strokeWidth="7">
          <path data-leg d="M-5 -12V-3" />
          <path data-leg d="M5 -12V-3" />
        </g>
        <rect x="-19" y="-36" width="10" height="19" rx="3" fill="#6c4cff" />
        <rect x="-12" y="-42" width="24" height="31" rx="9" fill="#ffd23f" />
        <path d="M-13 -36H17" strokeWidth="5" />
        <path d="M-9 -40C-7 -48 7 -48 9 -40Z" fill="#ff8fb1" />
        <g fill="#111" stroke="none">
          <circle cx="2" cy="-28" r="2" />
          <circle cx="8" cy="-28" r="2" />
        </g>
        <path d="M2 -21Q5 -18 8 -21" fill="none" strokeWidth="2" />
      </svg>
    </div>
  );
}
