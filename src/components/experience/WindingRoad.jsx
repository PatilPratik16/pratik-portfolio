import { useId } from "react";

const FADE = 56; // px over which the road fades out at both ends of the scene

/** Dashed line from a stop's text (`textY`) to the road's edge, with a dot at the text. */
function Connector({ stop, x, thickness, active }) {
  const dir = stop.above ? 1 : -1;
  const from = stop.textY + dir * 6;
  const to = stop.y - dir * (thickness / 2 + 2);
  const bend = (to - from) * 0.6;
  return (
    <g className="xp-link">
      <path
        d={`M${x} ${from}C${x} ${from + bend} ${x + 26} ${to - bend} ${x + 26} ${to}`}
        fill="none"
        className="stroke-orange"
        strokeWidth={active ? 3 : 2.5}
        strokeOpacity={active ? 1 : 0.6}
        strokeDasharray="6 5"
      />
      {active && <circle cx={x} cy={from} r="10" className="fill-orange" fillOpacity="0.3" />}
      <circle cx={x} cy={from} r={active ? 6.5 : 5} className="fill-orange" />
    </g>
  );
}

/** Small dashed arrow from the open stop down to its details. */
function DetailsArrow({ x, height }) {
  return (
    <g fill="none" className="stroke-orange" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d={`M${x} ${height - 19}V${height - 5}`} strokeDasharray="4 5" />
      <path d={`M${x - 6} ${height - 9}L${x} ${height - 3}L${x + 6} ${height - 9}`} />
    </g>
  );
}

/** Pencil sketch of buildings and browser windows, far behind the road. */
function Backdrop({ width, height }) {
  return (
    <g className="stroke-ink" fill="none" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.07">
      {Array.from({ length: Math.ceil(width / 380) }, (_, i) => (
        <g key={i} transform={`translate(${i * 380 + 30} ${height})`}>
          <path d="M0 0V-120H70V0M0 -100H70M8 -110h1M15 -110h1M14 -82H56M14 -68H46M14 -54H56M14 -40H38" />
          <path d="M86 0V-210H176V0M86 -188H176M94 -199h1M102 -199h1M100 -168H162V-120H100ZM100 -104H162M100 -90H148M100 -76H162" />
          <path d="M192 0V-150L232 -186L272 -150V0M192 -150H272M218 -124L206 -112L218 -100M246 -124L258 -112L246 -100M237 -128L227 -96" />
          <path d="M288 0V-96H352V0M288 -78H352M300 -60H340M300 -46H328" />
        </g>
      ))}
    </g>
  );
}

/**
 * The scribbled road across the experience map. sections/Experience.jsx draws everything with an `xp-` class
 * along it; it is complete by default.
 */
export default function WindingRoad({ scene, road, thickness, textLeft, active }) {
  const id = useId();
  const { width, height, stops } = scene;
  const line = { d: road.d, fill: "none", pathLength: road.total };

  return (
    <svg
      aria-hidden="true"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="pointer-events-none absolute left-0 top-0 max-w-none"
    >
      <defs>
        {/* Uneven gaps between pen strokes, tiled */}
        <pattern id={`${id}hatch`} width="34" height="34" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
          <path
            d="M4 2L5 25M11 12L10 33M17.5 -1L18.5 17M23 9L22 31M29.5 1L30.5 21"
            className="stroke-paper"
            strokeOpacity="0.75"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </pattern>
        {/* Roughens the road's edges, as if coloured in by hand */}
        <filter id={`${id}rough`} filterUnits="userSpaceOnUse" x="0" y="0" width={width} height={height}>
          <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="4" />
          <feDisplacementMap in="SourceGraphic" scale="7" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <linearGradient id={`${id}ends`} gradientUnits="userSpaceOnUse" x1="0" x2={width} y1="0" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset={FADE / width} stopColor="#fff" />
          <stop offset={1 - FADE / width} stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id={`${id}fade`} maskUnits="userSpaceOnUse" x="0" y="0" width={width} height={height}>
          <rect width={width} height={height} fill={`url(#${id}ends)`} />
        </mask>
      </defs>

      <g mask={`url(#${id}fade)`}>
        <Backdrop width={width} height={height} />
        <path {...line} className="stroke-ink/25" strokeWidth="2" strokeDasharray="8 12" />
        <g filter={`url(#${id}rough)`}>
          <path {...line} className="xp-road stroke-orange" strokeWidth={thickness} />
        </g>
        <path {...line} className="xp-road" stroke={`url(#${id}hatch)`} strokeWidth={thickness + 4} />
        <path {...line} className="xp-dashes stroke-paper" strokeWidth="3" />
      </g>

      {stops.map((stop, i) => (
        <Connector key={i} stop={stop} x={textLeft(stop) + 12} thickness={thickness} active={i === active} />
      ))}
      {stops[active] && <DetailsArrow x={textLeft(stops[active]) + 12} height={height} />}
    </svg>
  );
}
