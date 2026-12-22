/**
 * Tests for the theme helpers. Run with: npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  BLOT_COVER,
  getSnapshot,
  hexToRgb,
  inkBlotSvg,
  nextTheme,
  readPreference,
  resolveTheme,
  revealRadius,
  STORAGE_KEY,
  svgDataUri,
  writePreference,
} from "./theme.js";

function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: (k) => data.delete(k),
    data,
  };
}
const throwingStorage = {
  getItem() {
    throw new Error("SecurityError");
  },
  setItem() {
    throw new Error("QuotaExceededError");
  },
  removeItem() {
    throw new Error("SecurityError");
  },
};

test("readPreference validates stored values and survives blocked storage", () => {
  assert.equal(readPreference(memoryStorage({ [STORAGE_KEY]: "dark" })), "dark");
  assert.equal(readPreference(memoryStorage({ [STORAGE_KEY]: "light" })), "light");
  assert.equal(readPreference(memoryStorage({ [STORAGE_KEY]: "system" })), "system");
  assert.equal(readPreference(memoryStorage({ [STORAGE_KEY]: "purple" })), "system");
  assert.equal(readPreference(memoryStorage()), "system");
  assert.equal(readPreference(throwingStorage), "system");
  assert.equal(readPreference(null), "system");
  assert.equal(readPreference(undefined), "system");
});

test("writePreference stores explicit choices, clears 'system', and never throws", () => {
  const s = memoryStorage();
  writePreference(s, "dark");
  assert.equal(s.getItem(STORAGE_KEY), "dark");
  writePreference(s, "light");
  assert.equal(s.getItem(STORAGE_KEY), "light");
  writePreference(s, "system");
  assert.equal(s.data.has(STORAGE_KEY), false);
  writePreference(s, "nonsense");
  assert.equal(s.data.has(STORAGE_KEY), false);
  assert.doesNotThrow(() => writePreference(throwingStorage, "dark"));
  assert.doesNotThrow(() => writePreference(null, "dark"));
});

test("resolveTheme: explicit choice wins, 'system' follows the OS", () => {
  assert.equal(resolveTheme("light", true), "light");
  assert.equal(resolveTheme("dark", false), "dark");
  assert.equal(resolveTheme("system", true), "dark");
  assert.equal(resolveTheme("system", false), "light");
  assert.equal(resolveTheme(undefined, true), "dark");
  assert.equal(resolveTheme("bogus", false), "light");
});

test("nextTheme flips", () => {
  assert.equal(nextTheme("light"), "dark");
  assert.equal(nextTheme("dark"), "light");
});

test("revealRadius reaches the farthest corner", () => {
  assert.equal(revealRadius(0, 0, 300, 400), 500); // top-left → bottom-right
  assert.equal(revealRadius(300, 400, 300, 400), 500); // bottom-right → top-left
  assert.equal(revealRadius(150, 200, 300, 400), 250); // centre → any corner
  assert.equal(revealRadius(300, 0, 300, 400), 500); // top-right corner
  assert.equal(revealRadius(150, 0, 300, 400), Math.hypot(150, 400)); // top edge midpoint
  assert.equal(revealRadius(0, 200, 300, 400), Math.hypot(300, 200)); // left edge midpoint
});

test("hexToRgb", () => {
  assert.deepEqual(hexToRgb("#f3ecdd"), [243, 236, 221]);
  assert.deepEqual(hexToRgb(" #111111 "), [17, 17, 17]);
  assert.deepEqual(hexToRgb("#fff"), [255, 255, 255]);
  assert.equal(hexToRgb("oklab(0.5 0 0)"), null);
  assert.equal(hexToRgb(""), null);
  assert.equal(hexToRgb(undefined), null);
});

/** Samples every cubic segment of the blot path and returns the smallest distance to the centre. */
function minBlotRadius(svg) {
  const d = svg.match(/<path d="([^"]+)"/)[1];
  const nums = d.match(/-?\d+(\.\d+)?/g).map(Number);
  let [px, py] = nums.slice(0, 2);
  let min = Infinity;
  for (let i = 2; i + 5 < nums.length + 1; i += 6) {
    const [c1x, c1y, c2x, c2y, x, y] = nums.slice(i, i + 6);
    for (let t = 0; t <= 1; t += 0.02) {
      const u = 1 - t;
      const bx = u * u * u * px + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * x;
      const by = u * u * u * py + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * y;
      min = Math.min(min, Math.hypot(bx - 100, by - 100));
    }
    [px, py] = [x, y];
  }
  return min / 100;
}

test("inkBlotSvg is deterministic per seed, varies across seeds, and always covers BLOT_COVER", () => {
  assert.equal(inkBlotSvg(7), inkBlotSvg(7));
  assert.notEqual(inkBlotSvg(7), inkBlotSvg(8));
  for (let seed = 1; seed <= 300; seed++) {
    const svg = inkBlotSvg(seed);
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 200 200">/);
    assert.equal((svg.match(/<circle /g) || []).length, 3, "three droplets");
    const r = minBlotRadius(svg);
    assert.ok(r >= BLOT_COVER, `seed ${seed}: min radius ${r.toFixed(3)} < ${BLOT_COVER}`);
    assert.ok(r < 0.95, `seed ${seed}: blot must stay inside its box`);
  }
});

test("svgDataUri encodes safely for CSS url()", () => {
  const uri = svgDataUri(inkBlotSvg(1));
  assert.match(uri, /^url\("data:image\/svg\+xml,%3Csvg/);
  assert.ok(!uri.slice(5, -2).includes('"'), "no raw double quotes inside url()");
});

test("store falls back to light/system outside the browser", () => {
  assert.deepEqual(getSnapshot(), { preference: "system", theme: "light" });
});
