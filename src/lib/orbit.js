/**
 * Maths for the toolkit orbit: every skill group is a ring around a core. Resting rings are small and seen almost
 * edge-on, like an atom's; the open ring grows and turns to face the viewer. Pure, so it can be unit tested.
 */

const REST = { radius: 0.6, incline: 1.12 };
const OPEN = { radius: 1, incline: 0.3 };

const lerp = (a, b, t) => a + (b - a) * t;

/** A ring's shape. `open` runs from 0 (resting) to 1 (open); `lean` is its rotation on screen, in radians. */
export function ringShape({ index, count, open, radius }) {
  return {
    r: radius * lerp(REST.radius, OPEN.radius, open),
    incline: lerp(REST.incline, OPEN.incline, open),
    lean: (index * Math.PI) / Math.max(count, 1),
  };
}

/** Where a node sits on its ring: px from the centre, and `depth` from -1 (far side) to 1 (near side). */
export function nodeAt({ r, incline, lean }, angle) {
  const x = r * Math.cos(angle);
  const y = r * Math.sin(angle) * Math.cos(incline);
  return {
    x: x * Math.cos(lean) - y * Math.sin(lean),
    y: x * Math.sin(lean) + y * Math.cos(lean),
    depth: Math.sin(angle) * Math.sin(incline),
  };
}

/** Frame-rate independent easing towards a target; lands exactly on it once close. */
export function approach(value, target, dt, rate = 5) {
  const next = target + (value - target) * Math.exp(-rate * dt);
  return Math.abs(next - target) < 0.001 ? target : next;
}
