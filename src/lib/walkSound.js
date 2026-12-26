/**
 * The traveller's walking sound: a silly little tune, made in the browser with Web Audio (no sound files).
 * Every footstep plays the tune's next note, so the music keeps time with the feet. On by default, but browsers keep
 * a page silent until the visitor's first click, tap or key press; sections/Experience.jsx starts it on that.
 */

const STORAGE_KEY = "walk-sound";

/** On, unless the visitor turned it off on an earlier visit. */
export function soundWanted() {
  try {
    return localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

export function rememberSound(on) {
  try {
    localStorage.setItem(STORAGE_KEY, on ? "on" : "off");
  } catch {
    // storage blocked: the choice lasts for this visit only
  }
}

const VOLUME = 0.28;
const MIN_GAP = 0.115; // seconds between notes, so a quick dash doesn't turn into a buzz
const ROOT = 261.63; // C4

/** The tune, in semitones from C4, one entry per footstep; null is a rest. Ends on a cheeky "boop-boop". */
const TUNE = [
  0, 4, 7, 4, 9, 7, 4, 0, 2, 5, 9, 5, 11, 9, 7, 5, 0, 4, 7, 12, 11, 7, 9, 5, 4, 7, 2, 5, 0, null, 12, 12,
];
/** Tuba "oom" on every other step, one per four steps of the tune. */
const BASS = [0, 0, 5, 7, 0, 5, 7, 0];

export const frequency = (semitones) => ROOT * 2 ** (semitones / 12);

/** What footstep number `i` plays: `{ note, bass }` in semitones, null for silence. Loops with the tune. */
export function stepNotes(i) {
  const at = i % TUNE.length;
  return { note: TUNE[at], bass: at % 2 === 0 ? BASS[Math.floor(at / 4)] - 24 : null };
}

/** How many feet touched the ground while the leg swing went from one phase to another (radians). */
export function footfalls(before, after) {
  return Math.max(0, Math.floor(after / Math.PI) - Math.floor(before / Math.PI));
}

/** One short note that swoops on the way in ("bwip") and dies away quickly. */
function blip(ctx, out, at, { hz, type, level, length, swoop }) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(hz * swoop, at);
  osc.frequency.exponentialRampToValueAtTime(hz, at + 0.05);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(level, at + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(gain).connect(out);
  osc.start(at);
  osc.stop(at + length + 0.02);
}

/** Plays footstep `i` at time `at`. Without `tune` it is only the pat of a shoe, alternating between two feet. */
export function playStep(ctx, out, at, i, tune) {
  blip(ctx, out, at, { hz: i % 2 ? 150 : 120, type: "sine", level: 0.5, length: 0.07, swoop: 1.9 });
  if (!tune) return;
  const { note, bass } = stepNotes(i);
  if (note !== null) blip(ctx, out, at, { hz: frequency(note), type: "triangle", level: 0.7, length: 0.2, swoop: 0.72 });
  if (bass !== null) blip(ctx, out, at, { hz: frequency(bass), type: "square", level: 0.16, length: 0.16, swoop: 1.25 });
}

/**
 * The live sound. `turnOn` may be called at any time, but the browser may keep it silent until it is called from a
 * click, tap or key press. `onAudible(boolean)` reports whether sound can really be heard.
 */
export function createWalkSound(onAudible) {
  let ctx = null;
  let out = null;
  let on = false;
  let count = 0;
  let last = -1;

  return {
    turnOn() {
      if (!ctx) {
        const Context = window.AudioContext ?? window.webkitAudioContext;
        if (!Context) return;
        ctx = new Context();
        ctx.onstatechange = () => onAudible(on && ctx?.state === "running");
        out = ctx.createGain();
        out.gain.value = VOLUME;
        out.connect(ctx.destination);
      }
      if (!on) count = 0;
      on = true;
      ctx.resume().catch(() => {});
    },
    turnOff() {
      on = false;
      ctx?.suspend().catch(() => {});
    },
    step(tune) {
      if (!on || ctx.state !== "running" || ctx.currentTime - last < MIN_GAP) return;
      last = ctx.currentTime;
      playStep(ctx, out, last, count, tune);
      count += 1;
    },
    close() {
      on = false;
      if (ctx) ctx.onstatechange = null;
      ctx?.close().catch(() => {});
      ctx = null;
    },
  };
}
