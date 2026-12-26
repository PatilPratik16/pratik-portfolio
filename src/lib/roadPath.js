/**
 * Path maths for the road map in the Experience section. Pure functions, no DOM.
 * The road runs left to right, level at every stop, and climbs or drops halfway between two stops.
 */

const QUARTER = 0.5523; // cubic handle length for a quarter circle
const SAMPLES = 24; // per curve, for the length table
const OVERSHOOT = 30; // px past each side of the scene, so the frame cuts the road off cleanly

const round = (n) => Math.round(n * 10) / 10;

/**
 * Lays out the scene for `count` stops, oldest on the left. Text sits alternately above and below the road, ending
 * with the newest stop's text above it.
 * @param {{count:number, width:number, height:number, minColumn:number, thickness:number, gap:number, inset:number}} o
 *   `gap` is the space between road and text (for the connector); `inset` the road's distance from the scene's edge.
 */
export function layoutScene({ count, width, height, minColumn, thickness, gap, inset }) {
  const sceneWidth = Math.max(width, count * minColumn);
  const column = sceneWidth / count;
  const reach = thickness / 2 + gap;
  const stops = Array.from({ length: count }, (_, i) => {
    const above = (count - 1 - i) % 2 === 0;
    const y = above ? height - inset : inset;
    return { x: column * (i + 0.5), y, above, textY: above ? y - reach : y + reach };
  });
  return { width: sceneWidth, height, column, stops };
}

/** Straight line as a cubic. */
const line = (a, b) => [
  a,
  { x: a.x + (b.x - a.x) / 3, y: a.y + (b.y - a.y) / 3 },
  { x: b.x - (b.x - a.x) / 3, y: b.y - (b.y - a.y) / 3 },
  b,
];

/** Level, rounded corner, straight up or down, rounded corner, level. */
function step(a, b, turn) {
  if (a.y === b.y) return [line(a, b)];
  const dir = Math.sign(b.y - a.y);
  const mid = (a.x + b.x) / 2;
  const r = Math.min(turn, (b.x - a.x) / 2, Math.abs(b.y - a.y) / 2);
  const k = r * QUARTER;
  const p1 = { x: mid - r, y: a.y };
  const p2 = { x: mid, y: a.y + dir * r };
  const p3 = { x: mid, y: b.y - dir * r };
  const p4 = { x: mid + r, y: b.y };
  return [
    line(a, p1),
    [p1, { x: p1.x + k, y: p1.y }, { x: p2.x, y: p2.y - dir * k }, p2],
    line(p2, p3),
    [p3, { x: p3.x, y: p3.y + dir * k }, { x: p4.x - k, y: p4.y }, p4],
    line(p4, b),
  ];
}

function bezier([a, b, c, d], t) {
  const u = 1 - t;
  const mix = (k) => u ** 3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t ** 3 * d[k];
  return { x: mix("x"), y: mix("y") };
}

/**
 * Builds the road through the stops, from edge to edge of the scene.
 * @returns null without stops, else `{ d, total, table, stops }`, where `stops[i]` is the px along the road at stop i
 */
export function buildRoad({ stops, width }, turn) {
  if (!stops.length) return null;
  const last = stops[stops.length - 1];
  const points = [{ x: -OVERSHOOT, y: stops[0].y }, ...stops, { x: width + OVERSHOOT, y: last.y }];
  const table = [{ x: points[0].x, y: points[0].y, length: 0 }];
  const lengths = [];
  let d = `M${round(points[0].x)} ${round(points[0].y)}`;

  points.slice(1).forEach((to, i) => {
    for (const curve of step(points[i], to, turn)) {
      d += `C${curve.slice(1).map((p) => `${round(p.x)} ${round(p.y)}`).join(" ")}`;
      for (let s = 1; s <= SAMPLES; s++) {
        const p = bezier(curve, s / SAMPLES);
        const prev = table[table.length - 1];
        table.push({ ...p, length: prev.length + Math.hypot(p.x - prev.x, p.y - prev.y) });
      }
    }
    lengths.push(table[table.length - 1].length);
  });
  return { d, total: lengths[lengths.length - 1], table, stops: lengths.slice(0, -1) };
}

/** Point at `length` px along the road, clamped to its ends. */
export function pointAt({ table }, length) {
  const i = table.findIndex((p) => p.length >= length);
  const { x, y } = i === -1 ? table[table.length - 1] : table[i];
  if (i < 1) return { x, y };
  const a = table[i - 1];
  const t = (length - a.length) / (table[i].length - a.length || 1);
  return { x: a.x + (x - a.x) * t, y: a.y + (y - a.y) * t };
}

/** stroke-dasharray for centre-line dashes up to `drawn` px and nothing after it. */
export function dashPattern(drawn, total, { dash, gap }) {
  const out = [];
  for (let at = 0; at < drawn; at += dash + gap) out.push(Math.min(dash, drawn - at), gap);
  if (!out.length) return `0 ${round(total + 1)}`;
  out[out.length - 1] += total;
  return out.map(round).join(" ");
}
