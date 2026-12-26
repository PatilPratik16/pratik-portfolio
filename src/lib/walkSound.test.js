/**
 * Tests for the traveller's walking sound. Run with: npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { footfalls, frequency, stepNotes } from "./walkSound.js";

test("one footfall per half swing of the legs, none when standing still or resetting", () => {
  assert.equal(footfalls(0.1, 0.5), 0);
  assert.equal(footfalls(3, 3.2), 1);
  assert.equal(footfalls(3, 9.5), 3);
  assert.equal(footfalls(2, 2), 0);
  assert.equal(footfalls(9, 0), 0);
});

test("the tune loops and every note is a comfortable pitch", () => {
  for (let i = 0; i < 64; i++) {
    const { note, bass } = stepNotes(i);
    assert.deepEqual(stepNotes(i + 32), { note, bass });
    if (note !== null) assert.ok(frequency(note) >= 200 && frequency(note) <= 700);
    if (bass !== null) assert.ok(frequency(bass) >= 60 && frequency(bass) <= 120);
  }
});

test("the tuba plays on every other step", () => {
  assert.deepEqual([0, 1, 2, 3].map((i) => stepNotes(i).bass !== null), [true, false, true, false]);
});
