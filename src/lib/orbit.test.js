import test from "node:test";
import assert from "node:assert/strict";
import { approach, nodeAt, ringShape } from "./orbit.js";

test("an open ring is larger and faces the viewer more than a resting one", () => {
  const rest = ringShape({ index: 1, count: 5, open: 0, radius: 200 });
  const open = ringShape({ index: 1, count: 5, open: 1, radius: 200 });
  assert.equal(open.r, 200);
  assert.ok(rest.r < open.r);
  assert.ok(rest.incline > open.incline);
});

test("nodes never leave their ring's radius", () => {
  const ring = ringShape({ index: 2, count: 5, open: 0.5, radius: 100 });
  for (let a = 0; a < 7; a += 0.1) {
    const { x, y, depth } = nodeAt(ring, a);
    assert.ok(Math.hypot(x, y) <= ring.r + 1e-9);
    assert.ok(Math.abs(depth) <= 1);
  }
});

test("approach settles on its target and ignores a zero time step", () => {
  assert.equal(approach(0.4, 1, 0), 0.4);
  let v = 0;
  for (let i = 0; i < 200; i++) v = approach(v, 1, 1 / 60);
  assert.equal(v, 1);
});
