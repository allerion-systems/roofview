export type Point = { x: number; y: number };

export function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function cross(a: Point, b: Point, c: Point) {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

function footprint(points: Point[]) {
  let twiceArea = 0;
  for (let i = 2; i < points.length; i++) {
    twiceArea += cross(points[0], points[i - 1], points[i]);
  }
  return Math.abs(twiceArea) / 2;
}

function intersects(a: Point, b: Point, c: Point, d: Point) {
  for (const axis of ["x", "y"] as const) {
    if (
      Math.max(a[axis], b[axis]) < Math.min(c[axis], d[axis]) ||
      Math.max(c[axis], d[axis]) < Math.min(a[axis], b[axis])
    )
      return false;
  }
  return (
    cross(a, b, c) * cross(a, b, d) <= 0 && cross(c, d, a) * cross(c, d, b) <= 0
  );
}

// Traces are implicitly closed. Reject crossings and retraced edges before saving.
export function validPolygon(points: Point[]): boolean {
  const n = points.length;
  if (
    n < 3 ||
    points.some((p) => !Number.isFinite(p.x) || !Number.isFinite(p.y))
  )
    return false;
  for (let i = 0; i < n; i++) {
    const a = points[i],
      b = points[(i + 1) % n],
      c = points[(i + 2) % n];
    if (!distance(a, b)) return false;
    if (
      cross(a, b, c) === 0 &&
      (a.x - b.x) * (c.x - b.x) + (a.y - b.y) * (c.y - b.y) > 0
    )
      return false;
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      if (intersects(a, b, points[j], points[(j + 1) % n])) return false;
    }
  }
  return footprint(points) > 0;
}

// The horizontal run is 12 inches; only the dimension along the slope stretches.
export function facetArea(
  points: Point[],
  feetPerPixel: number,
  rise: number,
): number {
  if (
    !Number.isFinite(feetPerPixel) ||
    feetPerPixel <= 0 ||
    !Number.isFinite(rise) ||
    rise < 0
  )
    return 0;
  return footprint(points) * feetPerPixel ** 2 * Math.hypot(1, rise / 12);
}
