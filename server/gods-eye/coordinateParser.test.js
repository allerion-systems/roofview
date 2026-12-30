import assert from "node:assert/strict";
import test from "node:test";
import { parseCoordinateQuery } from "./coordinateParser.js";

test("decimal pairs preserve negative latitude and longitude", () => {
  assert.deepEqual(parseCoordinateQuery("38.8977,-77.0365"), {
    lat: 38.8977,
    lon: -77.0365,
    label: "38.8977° N, 77.0365° W",
  });
  assert.equal(parseCoordinateQuery("-38.8977,-77.0365")?.lat, -38.8977);
});

test("geo URI coordinates preserve signs", () => {
  assert.deepEqual(parseCoordinateQuery("geo:38.8977,-77.0365"), {
    lat: 38.8977,
    lon: -77.0365,
    label: "38.8977° N, 77.0365° W",
  });
});

test("hemisphere coordinates accept either order", () => {
  assert.deepEqual(parseCoordinateQuery("W 77.0365, N 38.8977"), {
    lat: 38.8977,
    lon: -77.0365,
    label: "38.8977° N, 77.0365° W",
  });
});

test("invalid ranges and ambiguous same-axis coordinates are rejected", () => {
  assert.equal(parseCoordinateQuery("91,0"), null);
  assert.equal(parseCoordinateQuery("38N,77N"), null);
});
