/**
 * Layout and navigation maths for the "wallet" card stack used by the Production sites tab.
 * One card is open (the active card); the others collapse into strips that peek out above
 * and below it, nearest strip on top. Everything here is pure so it can be unit tested.
 */

/** Visible height (px) of each collapsed strip. */
export const PEEK = 46;
/** Extra height a strip tucks under the card in front of it, so no gap shows. */
export const TUCK = 40;
/** How many strips stay visible on each side; deeper cards hide behind the last one. */
export const MAX_DEPTH = 4;
/** Horizontal inset (px) per level of depth, so deeper strips look further back. */
export const INSET_STEP = 14;
/** Tilts (deg) for collapsed strips, picked by card index so a card keeps its tilt as it moves.
 *  Kept small: on a ~1000px-wide card even 1deg lifts one end ~17px and would cover the strip behind. */
export const TILTS = [-0.6, 0.5, -0.35, 0.55];

/** Clamp an index into [0, count - 1]. Returns 0 for an empty list and for non-numbers. */
export function clampIndex(index, count) {
  if (!Number.isFinite(index) || count <= 0) return 0;
  return Math.min(Math.max(Math.trunc(index), 0), count - 1);
}

/**
 * Where every card sits for a given active card.
 * Returns one entry per card, in card order:
 *   { index, side: "above" | "active" | "below", depth, hidden, zIndex, top, bottom, inset, rotate }
 * `top` is set for strips above the card and `bottom` for strips below it (px, from the
 * container edge); the active card is in normal flow and has neither.
 */
export function stackLayout(count, active) {
  if (count <= 0) return [];
  const a = clampIndex(active, count);
  const above = Math.min(a, MAX_DEPTH);
  const below = Math.min(count - 1 - a, MAX_DEPTH);

  return Array.from({ length: count }, (_, index) => {
    if (index === a) {
      return { index, side: "active", depth: 0, hidden: false, zIndex: 100, top: null, bottom: null, inset: 0, rotate: 0 };
    }
    const side = index < a ? "above" : "below";
    const rawDepth = Math.abs(index - a);
    const depth = Math.min(rawDepth, MAX_DEPTH);
    const visibleOnSide = side === "above" ? above : below;
    const slot = visibleOnSide - depth; // 0 = outermost strip, touching the container edge
    return {
      index,
      side,
      depth,
      hidden: rawDepth > MAX_DEPTH,
      zIndex: 100 - rawDepth,
      top: side === "above" ? slot * PEEK : null,
      bottom: side === "below" ? slot * PEEK : null,
      inset: depth * INSET_STEP,
      rotate: TILTS[index % TILTS.length],
    };
  });
}

/** Padding the container needs so the strips above and below the active card have room. */
export function stackPadding(count, active) {
  if (count <= 0) return { top: 0, bottom: 0 };
  const a = clampIndex(active, count);
  return {
    top: Math.min(a, MAX_DEPTH) * PEEK,
    bottom: Math.min(count - 1 - a, MAX_DEPTH) * PEEK,
  };
}

/** Height of a collapsed strip: its visible band plus the part tucked under the next card. */
export const STRIP_HEIGHT = PEEK + TUCK;

/**
 * Next active index for a key press, or null if the key does nothing.
 * Up/Left go to the previous card, Down/Right to the next one, Home/End to the ends.
 * Stops at the ends rather than wrapping, like a physical stack.
 */
export function keyToIndex(key, active, count) {
  if (count <= 1) return null;
  const a = clampIndex(active, count);
  let next;
  switch (key) {
    case "ArrowUp":
    case "ArrowLeft":
      next = a - 1;
      break;
    case "ArrowDown":
    case "ArrowRight":
      next = a + 1;
      break;
    case "Home":
      next = 0;
      break;
    case "End":
      next = count - 1;
      break;
    default:
      return null;
  }
  next = clampIndex(next, count);
  return next === a ? null : next;
}

/** "02 / 03"-style counter label. */
export function counterLabel(active, count) {
  if (count <= 0) return "00 / 00";
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(clampIndex(active, count) + 1)} / ${pad(count)}`;
}

/** How long (ms) each card stays open while the stack is auto-playing. */
export const AUTO_MS = 4500;
/** After the visitor picks a card, auto-play holds for this long (ms) and then carries on. */
export const IDLE_MS = 6000;

/** Next card for auto-play: steps forward and wraps from the last card back to the first. */
export function autoNext(active, count) {
  if (count <= 1) return 0;
  return (clampIndex(active, count) + 1) % count;
}

/**
 * Whether the auto-play timer should run right now.
 * Auto-play loops forever; `enabled` is false only after the visitor presses pause.
 * Every other flag pauses it just while it holds: `held` for a short while after the visitor
 * picks a card, `hovered`/`focused` while they are using the stack.
 */
export function autoPlayRunning({ enabled, count, reducedMotion, held, hovered, focused, inView, pageVisible }) {
  return Boolean(enabled && count > 1 && !reducedMotion && !held && !hovered && !focused && inView && pageVisible);
}

/** Minimum horizontal travel (px) for a touch gesture to count as a swipe. */
export const SWIPE_MIN = 50;

/**
 * Index to open after a swipe, or null if the gesture was not a swipe.
 * A swipe must travel at least SWIPE_MIN sideways and more sideways than up/down (otherwise it is
 * a page scroll). Swiping left opens the next card, right the previous one; stops at the ends.
 */
export function swipeToIndex(dx, dy, active, count) {
  if (count <= 1 || !Number.isFinite(dx) || !Number.isFinite(dy)) return null;
  if (Math.abs(dx) < SWIPE_MIN || Math.abs(dx) <= Math.abs(dy)) return null;
  const a = clampIndex(active, count);
  const next = clampIndex(dx < 0 ? a + 1 : a - 1, count);
  return next === a ? null : next;
}

/**
 * scrollLeft that centres a tab in its horizontally scrolling row, clamped to the row's range.
 * Pure so the row only ever scrolls sideways (scrollIntoView could also scroll the page).
 */
export function centredScrollLeft({ tabLeft, tabWidth, rowWidth, scrollWidth }) {
  const max = Math.max(0, scrollWidth - rowWidth);
  const target = tabLeft + tabWidth / 2 - rowWidth / 2;
  return Math.min(Math.max(0, Math.round(target)), max);
}
