/**
 * How the traveller on the experience road map gets from one stop to another. Pure functions, no DOM.
 * Positions are px along the road (see roadPath.js). Strolling round the map, the traveller leaves at the road's end
 * on the right and comes back in at its start on the left.
 */

const SPEED = 600; // px per second
const MIN_SECONDS = 0.9;
const MAX_SECONDS = 1.8;

/**
 * A walk straight to a chosen stop, forwards or back.
 * @returns {{start:number, end:number, facing:1|-1, seconds:number}} seconds is 0 if already there
 */
export function planWalk({ from, to }) {
  const distance = Math.abs(to - from);
  return {
    start: from,
    end: to,
    facing: to < from ? -1 : 1,
    seconds: distance < 1 ? 0 : Math.min(MAX_SECONDS, Math.max(MIN_SECONDS, distance / SPEED)),
  };
}

/** Position on the road after a step that may have run past its end. */
export function wrapToRoad(at, total) {
  return at > total ? at - total : Math.max(0, at);
}

/** Distance from one position to another walking forwards only, round the lap if `to` isn't ahead. */
export function distanceAhead(from, to, total) {
  return to > from ? to - from : to - from + total;
}

/** The last stop at or before `at`, or -1 before the first one. */
export function lastStopPassed(stops, at) {
  return stops.reduce((passed, stop, i) => (stop <= at ? i : passed), -1);
}
