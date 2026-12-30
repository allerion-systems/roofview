import { test } from "node:test";
import assert from "node:assert/strict";
import { distance, facetArea, validPolygon } from "./geometry.ts";
const box = [
  { x: 0, y: 0 },
  { x: 80, y: 0 },
  { x: 80, y: 60 },
  { x: 0, y: 60 },
];
test("scaled 40 x 30 roof, flat and 5:12, either trace direction", () => {
  const scale = 50 / distance(box[0], box[2]);
  assert.equal(scale, 0.5);
  assert.ok(validPolygon(box));
  assert.equal(facetArea(box, scale, 0), 1200);
  assert.equal(facetArea([...box].reverse(), scale, 5), 1300);
});
test("reject crossings, collapsed edges and invalid scale", () => {
  assert.ok(!validPolygon([box[0], box[2], box[1], box[3]]));
  assert.ok(!validPolygon([...box, box[3]]));
  assert.equal(facetArea(box, Infinity, 6), 0);
});
test("concave hip outline subtracts indentation", () => {
  const outline = [...box.slice(0, 3), { x: 40, y: 30 }, box[3]];
  assert.ok(validPolygon(outline));
  assert.equal(facetArea(outline, 1, 0), 3600);
});
