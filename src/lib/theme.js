/**
 * Light / dark theme: pure helpers plus a tiny external store (no React).
 * The no-flash boot script in index.html mirrors `resolveTheme()`; keep the two in sync.
 */

export const THEMES = ["light", "dark"];
export const PREFERENCES = ["light", "dark", "system"];
export const STORAGE_KEY = "theme";
/** `--color-paper` per theme, used for <meta name="theme-color">. Keep in sync with src/index.css. */
export const PAPER = { light: "#f6f1e7", dark: "#121117" };

export function readPreference(storage) {
  try {
    const value = storage?.getItem(STORAGE_KEY);
    return value === "light" || value === "dark" ? value : "system";
  } catch {
    return "system";
  }
}

export function writePreference(storage, preference) {
  try {
    if (preference === "light" || preference === "dark") storage?.setItem(STORAGE_KEY, preference);
    else storage?.removeItem(STORAGE_KEY);
  } catch {
    /* storage blocked or full: the choice simply won't persist */
  }
}

export function resolveTheme(preference, systemPrefersDark) {
  if (preference === "light" || preference === "dark") return preference;
  return systemPrefersDark ? "dark" : "light";
}

export const nextTheme = (theme) => (theme === "dark" ? "light" : "dark");

/** Distance from (x, y) to the farthest corner of a width × height box: the radius that covers it all. */
export function revealRadius(x, y, width, height) {
  return Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
}

/** "#f3ecdd" / "#fff" → [243, 236, 221]; anything else → null. */
export function hexToRgb(hex) {
  const m = String(hex ?? "").trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return null;
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join("") : m[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}

/** Small deterministic PRNG (mulberry32) so a seed always yields the same blot. */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const r1 = (n) => Math.round(n * 10) / 10;

/** Closed, smooth path through points (Catmull-Rom → cubic Bézier). */
function smoothPath(points) {
  const n = points.length;
  let d = `M${r1(points[0][0])} ${r1(points[0][1])}`;
  for (let i = 0; i < n; i++) {
    const [x0, y0] = points[(i - 1 + n) % n];
    const [x1, y1] = points[i];
    const [x2, y2] = points[(i + 1) % n];
    const [x3, y3] = points[(i + 2) % n];
    d += `C${r1(x1 + (x2 - x0) / 6)} ${r1(y1 + (y2 - y0) / 6)} ${r1(x2 - (x3 - x1) / 6)} ${r1(y2 - (y3 - y1) / 6)} ${r1(x2)} ${r1(y2)}`;
  }
  return `${d}Z`;
}

/**
 * The main blot is guaranteed to contain a circle of this radius (as a share of the SVG half-size), so a mask
 * sized `2 * radius / BLOT_COVER` covers a viewport whose farthest corner is `radius` away. Verified in tests.
 */
export const BLOT_COVER = 0.7;

/**
 * An organic ink blot (plus a few droplets) as an SVG string on a 200×200 box centred at 100,100.
 * Control points sit at 0.78–0.90 of the half-size; droplets land just outside the blot.
 */
export function inkBlotSvg(seed = 1) {
  const rand = rng(seed);
  const count = 9;
  const points = Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.25;
    const radius = 100 * (0.78 + rand() * 0.12);
    return [100 + Math.cos(angle) * radius, 100 + Math.sin(angle) * radius];
  });
  const drops = Array.from({ length: 3 }, () => {
    const angle = rand() * Math.PI * 2;
    const dist = 100 * (0.9 + rand() * 0.06);
    return `<circle cx="${r1(100 + Math.cos(angle) * dist)}" cy="${r1(100 + Math.sin(angle) * dist)}" r="${r1(2 + rand() * 3)}"/>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><g fill="#000"><path d="${smoothPath(points)}"/>${drops}</g></svg>`;
}

export const svgDataUri = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

/* ───────────────────────────── store ───────────────────────────── */

const listeners = new Set();
let state = null;

const hasWindow = () => typeof window !== "undefined" && typeof document !== "undefined";
function storage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
function systemQuery() {
  return typeof window.matchMedia === "function" ? window.matchMedia("(prefers-color-scheme: dark)") : null;
}

/** Writes the theme onto <html> (and the browser UI colour). Safe to call repeatedly. */
export function applyThemeToDocument(theme) {
  const root = document.documentElement;
  root.setAttribute("data-theme", theme);
  root.style.colorScheme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", PAPER[theme]);
}

function commit(preference) {
  const theme = resolveTheme(preference, !!systemQuery()?.matches);
  if (state && state.preference === preference && state.theme === theme) return;
  state = { preference, theme };
  applyThemeToDocument(theme);
  listeners.forEach((cb) => cb());
}

function init() {
  if (state) return;
  if (!hasWindow()) {
    state = { preference: "system", theme: "light" };
    return;
  }
  const preference = readPreference(storage());
  state = { preference, theme: resolveTheme(preference, !!systemQuery()?.matches) };
  applyThemeToDocument(state.theme);
  // Follow the OS while on "system"
  systemQuery()?.addEventListener?.("change", () => {
    if (state.preference === "system") commit("system");
  });
  // Other tabs
  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEY || e.key === null) commit(readPreference(storage()));
  });
}

export function subscribe(callback) {
  init();
  listeners.add(callback);
  return () => listeners.delete(callback);
}

export function getSnapshot() {
  init();
  return state;
}

export const SERVER_SNAPSHOT = Object.freeze({ preference: "system", theme: "light" });

/** Sets and persists a preference ("light" | "dark" | "system"). Invalid values fall back to "system". */
export function setPreference(preference) {
  init();
  const pref = PREFERENCES.includes(preference) ? preference : "system";
  writePreference(storage(), pref);
  commit(pref);
}

/** What the resolved theme would be for a preference, without applying it. */
export function previewTheme(preference) {
  init();
  return resolveTheme(preference, !!(hasWindow() && systemQuery()?.matches));
}
