import assert from "node:assert/strict";
import test from "node:test";
import { deepFryCssFilter, deepFryPixels } from "./deep-fry";

test("clean deep fry leaves pixels unchanged", () => {
  const source = new Uint8ClampedArray([12, 80, 220, 255]);
  assert.deepEqual(Array.from(deepFryPixels(source, 1, 1, 0)), Array.from(source));
  assert.equal(deepFryCssFilter(0), "none");
});

test("deep fry is deterministic and preserves alpha", () => {
  const source = new Uint8ClampedArray([
    50, 90, 140, 210,
    210, 120, 30, 255,
  ]);
  const first = deepFryPixels(source, 2, 1, 3);
  const second = deepFryPixels(source, 2, 1, 3);
  assert.deepEqual(Array.from(first), Array.from(second));
  assert.notDeepEqual(Array.from(first), Array.from(source));
  assert.equal(first[3], 210);
  assert.equal(first[7], 255);
});

test("nuclear fry creates distinct photocopy deterioration from burnt", () => {
  const source = new Uint8ClampedArray(16 * 16 * 4);
  for (let index = 0; index < source.length; index += 4) {
    const pixel = index / 4;
    source[index] = (pixel * 17) % 256;
    source[index + 1] = (pixel * 31) % 256;
    source[index + 2] = (pixel * 47) % 256;
    source[index + 3] = 255;
  }

  const burnt = deepFryPixels(source, 16, 16, 2);
  const nuclear = deepFryPixels(source, 16, 16, 3);
  const damage = (pixels: Uint8ClampedArray) => pixels.reduce((total, value, index) => (
    index % 4 === 3 ? total : total + Math.abs(value - source[index])
  ), 0);

  assert.ok(damage(nuclear) > damage(burnt) * 0.7);
  assert.notDeepEqual(Array.from(nuclear), Array.from(burnt));
});

test("nuclear fry uses fine irregular grain instead of repeated macroblocks", () => {
  const source = new Uint8ClampedArray(12 * 12 * 4);
  for (let index = 0; index < source.length; index += 4) {
    source[index] = 180;
    source[index + 1] = 180;
    source[index + 2] = 180;
    source[index + 3] = 255;
  }

  const nuclear = deepFryPixels(source, 12, 12, 3);
  const firstRow = Array.from({ length: 12 }, (_, x) => nuclear[x * 4]);
  assert.ok(new Set(firstRow).size >= 5);
  assert.notDeepEqual(firstRow.slice(0, 6), firstRow.slice(6, 12));
});
