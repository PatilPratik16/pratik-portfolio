/**
 * Tests for the Production sites card stack maths. Run with: npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  autoNext,
  autoPlayRunning,
  clampIndex,
  counterLabel,
  INSET_STEP,
  keyToIndex,
  MAX_DEPTH,
  PEEK,
  stackLayout,
  stackPadding,
  SWIPE_MIN,
  swipeToIndex,
  centredScrollLeft,
  TILTS,
} from "./cardStack.js";

test("clampIndex keeps indexes in range", () => {
  assert.equal(clampIndex(-3, 3), 0);
  assert.equal(clampIndex(1, 3), 1);
  assert.equal(clampIndex(9, 3), 2);
  assert.equal(clampIndex(1.7, 3), 1);
  assert.equal(clampIndex(NaN, 3), 0);
  assert.equal(clampIndex(undefined, 3), 0);
  assert.equal(clampIndex(2, 0), 0);
});

test("stackLayout: empty list gives no cards", () => {
  assert.deepEqual(stackLayout(0, 0), []);
});

test("stackLayout: a single card is just the open card", () => {
  const [only] = stackLayout(1, 0);
  assert.equal(only.side, "active");
  assert.equal(only.rotate, 0);
  assert.equal(only.inset, 0);
});

test("stackLayout: first card open puts every other card below", () => {
  const l = stackLayout(3, 0);
  assert.deepEqual(l.map((c) => c.side), ["active", "below", "below"]);
  // nearest strip sits next to the card (one PEEK from the edge), the deeper one at the edge
  assert.equal(l[1].bottom, PEEK);
  assert.equal(l[2].bottom, 0);
  assert.equal(l[1].top, null);
});

test("stackLayout: middle card open splits the stack above and below", () => {
  const l = stackLayout(3, 1);
  assert.deepEqual(l.map((c) => c.side), ["above", "active", "below"]);
  assert.equal(l[0].top, 0);
  assert.equal(l[2].bottom, 0);
  assert.equal(l[0].depth, 1);
  assert.equal(l[2].depth, 1);
});

test("stackLayout: last card open puts every other card above", () => {
  const l = stackLayout(3, 2);
  assert.deepEqual(l.map((c) => c.side), ["above", "above", "active"]);
  assert.equal(l[0].top, 0); // outermost
  assert.equal(l[1].top, PEEK); // nearest
});

test("stackLayout: the open card is always on top and nearer strips cover deeper ones", () => {
  for (let active = 0; active < 6; active++) {
    const l = stackLayout(6, active);
    const open = l.find((c) => c.side === "active");
    assert.equal(open.index, active);
    for (const c of l) {
      if (c !== open) assert.ok(c.zIndex < open.zIndex);
    }
    for (const a of l) {
      for (const b of l) {
        if (a.side === b.side && a.side !== "active" && a.depth < b.depth) assert.ok(a.zIndex > b.zIndex);
      }
    }
  }
});

test("stackLayout: deeper strips are inset further and keep their tilt by card index", () => {
  const l = stackLayout(4, 0);
  assert.equal(l[1].inset, INSET_STEP);
  assert.equal(l[3].inset, 3 * INSET_STEP);
  assert.equal(l[2].rotate, TILTS[2]);
  // the same card keeps its tilt when it moves to the other side
  assert.equal(stackLayout(4, 3)[2].rotate, TILTS[2]);
});

test("stackLayout: cards deeper than MAX_DEPTH are hidden behind the last visible strip", () => {
  const count = MAX_DEPTH + 3;
  const l = stackLayout(count, 0);
  const visible = l.filter((c) => c.side === "below" && !c.hidden);
  const hidden = l.filter((c) => c.hidden);
  assert.equal(visible.length, MAX_DEPTH);
  assert.equal(hidden.length, 2);
  for (const c of hidden) {
    assert.equal(c.depth, MAX_DEPTH);
    assert.equal(c.bottom, 0); // parked at the edge, under the outermost strip
    assert.ok(c.zIndex < visible.at(-1).zIndex);
  }
});

test("stackLayout: out-of-range active index is clamped", () => {
  assert.equal(stackLayout(3, 10)[2].side, "active");
  assert.equal(stackLayout(3, -1)[0].side, "active");
});

test("stackPadding leaves room for the visible strips on each side", () => {
  assert.deepEqual(stackPadding(0, 0), { top: 0, bottom: 0 });
  assert.deepEqual(stackPadding(1, 0), { top: 0, bottom: 0 });
  assert.deepEqual(stackPadding(3, 0), { top: 0, bottom: 2 * PEEK });
  assert.deepEqual(stackPadding(3, 1), { top: PEEK, bottom: PEEK });
  assert.deepEqual(stackPadding(3, 2), { top: 2 * PEEK, bottom: 0 });
  assert.deepEqual(stackPadding(20, 0), { top: 0, bottom: MAX_DEPTH * PEEK });
});

test("keyToIndex moves through the stack and stops at the ends", () => {
  assert.equal(keyToIndex("ArrowDown", 0, 3), 1);
  assert.equal(keyToIndex("ArrowRight", 1, 3), 2);
  assert.equal(keyToIndex("ArrowUp", 2, 3), 1);
  assert.equal(keyToIndex("ArrowLeft", 1, 3), 0);
  assert.equal(keyToIndex("Home", 2, 3), 0);
  assert.equal(keyToIndex("End", 0, 3), 2);
  // already at an end: nothing to do
  assert.equal(keyToIndex("ArrowUp", 0, 3), null);
  assert.equal(keyToIndex("ArrowDown", 2, 3), null);
  assert.equal(keyToIndex("Home", 0, 3), null);
  assert.equal(keyToIndex("End", 2, 3), null);
});

test("keyToIndex ignores other keys and tiny stacks", () => {
  assert.equal(keyToIndex("Enter", 0, 3), null);
  assert.equal(keyToIndex("a", 0, 3), null);
  assert.equal(keyToIndex("ArrowDown", 0, 1), null);
  assert.equal(keyToIndex("ArrowDown", 0, 0), null);
});

test("counterLabel pads and clamps", () => {
  assert.equal(counterLabel(0, 3), "01 / 03");
  assert.equal(counterLabel(2, 3), "03 / 03");
  assert.equal(counterLabel(7, 3), "03 / 03");
  assert.equal(counterLabel(0, 12), "01 / 12");
  assert.equal(counterLabel(0, 0), "00 / 00");
});

test("autoNext steps forward and wraps to the first card", () => {
  assert.equal(autoNext(0, 3), 1);
  assert.equal(autoNext(1, 3), 2);
  assert.equal(autoNext(2, 3), 0);
  assert.equal(autoNext(9, 3), 0); // clamped to the last card, then wraps
  assert.equal(autoNext(0, 1), 0);
  assert.equal(autoNext(0, 0), 0);
});

test("autoPlayRunning runs only when nothing holds it back", () => {
  const base = { enabled: true, count: 3, reducedMotion: false, hovered: false, focused: false, inView: true, pageVisible: true };
  assert.equal(autoPlayRunning(base), true);
  assert.equal(autoPlayRunning({ ...base, enabled: false }), false, "visitor pressed pause");
  assert.equal(autoPlayRunning({ ...base, held: true }), false, "visitor just picked a card");
  assert.equal(autoPlayRunning({ ...base, held: false }), true, "hold is over: carries on");
  assert.equal(autoPlayRunning({ ...base, count: 1 }), false, "nothing to cycle");
  assert.equal(autoPlayRunning({ ...base, reducedMotion: true }), false, "prefers reduced motion");
  assert.equal(autoPlayRunning({ ...base, hovered: true }), false, "pointer over the stack");
  assert.equal(autoPlayRunning({ ...base, focused: true }), false, "keyboard focus inside");
  assert.equal(autoPlayRunning({ ...base, inView: false }), false, "scrolled away");
  assert.equal(autoPlayRunning({ ...base, pageVisible: false }), false, "tab hidden");
  assert.equal(autoPlayRunning({}), false);
});

test("swipeToIndex: left opens the next card, right the previous one", () => {
  assert.equal(swipeToIndex(-80, 5, 0, 3), 1);
  assert.equal(swipeToIndex(80, -5, 2, 3), 1);
  assert.equal(swipeToIndex(-SWIPE_MIN, 0, 1, 3), 2); // exactly the threshold counts
});

test("swipeToIndex ignores taps, short drags and vertical scrolls", () => {
  assert.equal(swipeToIndex(-(SWIPE_MIN - 1), 0, 0, 3), null, "too short");
  assert.equal(swipeToIndex(-80, 120, 0, 3), null, "mostly vertical: a page scroll");
  assert.equal(swipeToIndex(-80, 80, 0, 3), null, "diagonal tie is not a swipe");
  assert.equal(swipeToIndex(0, 0, 0, 3), null, "tap");
  assert.equal(swipeToIndex(NaN, 0, 0, 3), null);
});

test("swipeToIndex stops at the ends and needs more than one card", () => {
  assert.equal(swipeToIndex(-80, 0, 2, 3), null);
  assert.equal(swipeToIndex(80, 0, 0, 3), null);
  assert.equal(swipeToIndex(-80, 0, 0, 1), null);
  assert.equal(swipeToIndex(-80, 0, 0, 0), null);
});

test("centredScrollLeft centres the tab and stays within the row", () => {
  // row 300 wide, content 1000 wide; tab at 500 (100 wide) -> centre 550 -> scrollLeft 400
  assert.equal(centredScrollLeft({ tabLeft: 500, tabWidth: 100, rowWidth: 300, scrollWidth: 1000 }), 400);
  assert.equal(centredScrollLeft({ tabLeft: 0, tabWidth: 100, rowWidth: 300, scrollWidth: 1000 }), 0, "clamped at start");
  assert.equal(centredScrollLeft({ tabLeft: 950, tabWidth: 50, rowWidth: 300, scrollWidth: 1000 }), 700, "clamped at end");
  assert.equal(centredScrollLeft({ tabLeft: 50, tabWidth: 50, rowWidth: 500, scrollWidth: 400 }), 0, "row does not scroll");
});
