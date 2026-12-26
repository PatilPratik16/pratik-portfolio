/**
 * Tests for the experience road map maths. Run with: npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildRoad, dashPattern, layoutScene, pointAt } from "./roadPath.js";

const base = { count: 3, width: 1080, height: 400, minColumn: 264, thickness: 50, gap: 50, inset: 60 };
const near = (a, b, slack = 0.5) => assert.ok(Math.abs(a - b) <= slack, `${a} is not within ${slack} of ${b}`);

test("the scene fills its frame, and outgrows it when the stops need more room", () => {
  assert.equal(layoutScene(base).width, 1080);
  assert.equal(layoutScene({ ...base, width: 280 }).width, 3 * 264);
  assert.equal(layoutScene({ ...base, count: 6 }).width, 6 * 264);
});

test("text alternates sides of the road, with the newest stop's above it", () => {
  for (const count of [1, 2, 3, 4]) {
    const { stops } = layoutScene({ ...base, count });
    assert.equal(stops[count - 1].above, true);
    stops.slice(1).forEach((s, i) => assert.notEqual(s.above, stops[i].above));
    stops.forEach((s) => assert.equal(Math.abs(s.textY - s.y), 75));
  }
});

test("no stops, no road", () => {
  assert.equal(buildRoad(layoutScene({ ...base, count: 0 }), 90), null);
});

test("the road crosses the whole scene through every stop, never going back", () => {
  for (const count of [1, 2, 3, 5]) {
    const scene = layoutScene({ ...base, count });
    const road = buildRoad(scene, 90);
    assert.ok(!road.d.includes("NaN"));
    assert.ok(pointAt(road, 0).x < 0);
    assert.ok(pointAt(road, road.total).x > scene.width);
    scene.stops.forEach((s, i) => {
      const p = pointAt(road, road.stops[i]);
      near(p.x, s.x);
      near(p.y, s.y);
    });
    for (let i = 1; i < road.table.length; i++) assert.ok(road.table[i].x >= road.table[i - 1].x - 1e-6);
  }
});

test("it changes height only midway between stops, clear of the text columns", () => {
  const scene = layoutScene(base);
  const { table } = buildRoad(scene, 90);
  table
    .filter((p) => Math.abs(p.x - scene.stops[1].x) < scene.column / 2 - 90)
    .forEach((p) => near(p.y, scene.stops[1].y));
});

test("pointAt interpolates and clamps", () => {
  const road = buildRoad(layoutScene(base), 90);
  near(pointAt(road, 40).x, 10);
  assert.deepEqual(pointAt(road, -5), pointAt(road, 0));
  assert.deepEqual(pointAt(road, road.total + 99), pointAt(road, road.total));
});

test("dashPattern stops at the drawn length", () => {
  const opts = { dash: 10, gap: 10 };
  assert.equal(dashPattern(0, 100, opts), "0 101");
  assert.equal(dashPattern(35, 100, opts), "10 10 10 110");
  assert.equal(dashPattern(25, 100, opts), "10 10 5 110");
});
