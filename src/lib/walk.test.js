/**
 * Tests for the traveller's walks on the experience road map. Run with: npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { distanceAhead, lastStopPassed, planWalk, wrapToRoad } from "./walk.js";

const total = 1500;

test("walks forwards facing right and backwards facing left", () => {
  assert.deepEqual(planWalk({ from: 200, to: 800 }), { start: 200, end: 800, facing: 1, seconds: 1 });
  const back = planWalk({ from: 800, to: 200 });
  assert.equal(back.facing, -1);
  assert.equal(back.end, 200);
});

test("running past the road's end comes back in at its start", () => {
  assert.equal(wrapToRoad(1400, total), 1400);
  assert.equal(wrapToRoad(1600, total), 100);
  assert.equal(wrapToRoad(-5, total), 0);
});

test("walks last between 0.9 and 1.8 seconds, and staying put takes none", () => {
  assert.equal(planWalk({ from: 0, to: 50 }).seconds, 0.9);
  assert.equal(planWalk({ from: 0, to: 1400 }).seconds, 1.8);
  assert.equal(planWalk({ from: 300, to: 300 }).seconds, 0);
});

test("distanceAhead only ever goes forwards", () => {
  assert.equal(distanceAhead(200, 800, total), 600);
  assert.equal(distanceAhead(1300, 200, total), 400);
  assert.equal(distanceAhead(200, 200, total), total);
});

test("lastStopPassed finds the latest stop reached", () => {
  const stops = [200, 800, 1300];
  assert.deepEqual([0, 200, 799, 800, 5000].map((at) => lastStopPassed(stops, at)), [-1, 0, 0, 1, 2]);
});
