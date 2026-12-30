import { distance, facetArea, type Point } from './geometry';

export type EdgeType = 'ridge' | 'valley' | 'eave' | 'hip' | 'rake';
export const EDGE_TYPES: EdgeType[] = ['ridge', 'hip', 'valley', 'eave', 'rake'];
export const EDGE_META: Record<EdgeType, { label: string; color: string; note: string }> = {
  ridge: { label: 'Ridge', color: '#e8461e', note: 'Horizontal peak where two planes meet at the top.' },
  hip: { label: 'Hip', color: '#f0a020', note: 'Sloped external line running from ridge down to a corner.' },
  valley: { label: 'Valley', color: '#1d8a95', note: 'Internal channel where two planes meet and water collects.' },
  eave: { label: 'Eave', color: '#2a7fd0', note: 'Lower horizontal edge where the gutter hangs.' },
  rake: { label: 'Rake', color: '#a8507a', note: 'Sloped edge at a gable end, from eave to ridge.' },
};

export type Facet = { id: string; name: string; points: Point[]; rise: number };
export type Edge = { id: string; type: EdgeType; a: Point; b: Point };
export type Calibration = { a: Point; b: Point; feet: number };

export type RoofReport = {
  id: string;
  address: string;
  createdAt: number;
  updatedAt: number;
  image: string;
  imageLabel: string;
  imgW: number;
  imgH: number;
  calibration: Calibration;
  facets: Facet[];
  edges: Edge[];
};

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export const feetPerPixel = (c: Calibration) => {
  const d = distance(c.a, c.b);
  return d > 0 ? c.feet / d : 0;
};

export const pitchFactor = (rise: number) => Math.sqrt(144 + rise * rise) / 12;

export function centroid(pts: Point[]): Point {
  const n = pts.length || 1;
  return { x: pts.reduce((s, p) => s + p.x, 0) / n, y: pts.reduce((s, p) => s + p.y, 0) / n };
}

export function summarize(r: Pick<RoofReport, 'calibration' | 'facets' | 'edges'>) {
  const fpp = feetPerPixel(r.calibration);
  const facets = r.facets.map((f) => {
    const sloped = facetArea(f.points, fpp, f.rise);
    return { ...f, sloped, plan: sloped / pitchFactor(f.rise) };
  });
  const totalArea = facets.reduce((s, f) => s + f.sloped, 0);
  const edges = r.edges.map((e) => ({ ...e, length: distance(e.a, e.b) * fpp }));
  const edgeTotals = EDGE_TYPES.map((t) => ({
    type: t,
    count: edges.filter((e) => e.type === t).length,
    length: edges.filter((e) => e.type === t).reduce((s, e) => s + e.length, 0),
  }));
  const riseWeighted = totalArea ? facets.reduce((s, f) => s + f.rise * f.sloped, 0) / totalArea : 0;
  return { fpp, facets, totalArea, squares: totalArea / 100, edges, edgeTotals, predominantPitch: riseWeighted };
}

export const fmt = (n: number, d = 1) => n.toLocaleString(undefined, { minimumFractionDigits: d, maximumFractionDigits: d });

const BASE = import.meta.env.BASE_URL;
const P = (x: number, y: number): Point => ({ x, y });
const TL = P(245, 293), TR = P(790, 293), BR = P(790, 648), BL = P(245, 648), R1 = P(425, 462), R2 = P(610, 462);

export const SAMPLE_IMAGE = `${BASE}sample-roof.jpg`;
export const SAMPLE_REPORT: RoofReport = {
  id: 'sample',
  address: '1418 Larkspur Lane, Sample Parcel',
  createdAt: Date.UTC(2025, 3, 14, 15, 20),
  updatedAt: Date.UTC(2025, 3, 14, 15, 20),
  image: SAMPLE_IMAGE,
  imageLabel: 'RoofView sample aerial (illustrative)',
  imgW: 1024,
  imgH: 1024,
  calibration: { a: TL, b: TR, feet: 54.5 },
  facets: [
    { id: 'f1', name: 'North', points: [TL, TR, R2, R1], rise: 6 },
    { id: 'f2', name: 'South', points: [BL, R1, R2, BR], rise: 6 },
    { id: 'f3', name: 'West', points: [TL, R1, BL], rise: 6 },
    { id: 'f4', name: 'East', points: [TR, BR, R2], rise: 6 },
  ],
  edges: [
    { id: 'e1', type: 'ridge', a: R1, b: R2 },
    { id: 'e2', type: 'hip', a: TL, b: R1 },
    { id: 'e3', type: 'hip', a: BL, b: R1 },
    { id: 'e4', type: 'hip', a: TR, b: R2 },
    { id: 'e5', type: 'hip', a: BR, b: R2 },
    { id: 'e6', type: 'eave', a: TL, b: TR },
    { id: 'e7', type: 'eave', a: TR, b: BR },
    { id: 'e8', type: 'eave', a: BR, b: BL },
    { id: 'e9', type: 'eave', a: BL, b: TL },
  ],
};
