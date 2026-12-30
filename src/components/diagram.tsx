import { EDGE_META, centroid, fmt, summarize, type RoofReport } from '@/lib/roof';

const FILLS = ['#e8461e', '#1d8a95', '#f0a020', '#2a7fd0', '#a8507a', '#5b8a3a'];

export function RoofDiagram({
  report,
  showImage = true,
  labels = true,
  className,
}: {
  report: RoofReport;
  showImage?: boolean;
  labels?: boolean;
  className?: string;
}) {
  const s = summarize(report);
  const pts = report.facets.flatMap((f) => f.points).concat(report.edges.flatMap((e) => [e.a, e.b]));
  const pad = report.imgW * 0.06;
  const vb = showImage || pts.length === 0
    ? `0 0 ${report.imgW} ${report.imgH}`
    : (() => {
        const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
        const x = Math.min(...xs) - pad, y = Math.min(...ys) - pad;
        return `${x} ${y} ${Math.max(...xs) - x + pad} ${Math.max(...ys) - y + pad}`;
      })();
  const u = report.imgW / 1000;
  return (
    <svg viewBox={vb} className={className} preserveAspectRatio="xMidYMid meet">
      {showImage && <image href={report.image} width={report.imgW} height={report.imgH} />}
      {showImage && <rect width={report.imgW} height={report.imgH} fill="#0c1424" opacity={0.25} />}
      {s.facets.map((f, i) => (
        <polygon
          key={f.id}
          points={f.points.map((p) => `${p.x},${p.y}`).join(' ')}
          fill={FILLS[i % FILLS.length]}
          fillOpacity={showImage ? 0.28 : 0.14}
          stroke={showImage ? '#fff' : '#1b2638'}
          strokeWidth={1.5 * u}
          strokeLinejoin="round"
        />
      ))}
      {s.edges.map((e) => {
        const m = { x: (e.a.x + e.b.x) / 2, y: (e.a.y + e.b.y) / 2 };
        return (
          <g key={e.id}>
            <line x1={e.a.x} y1={e.a.y} x2={e.b.x} y2={e.b.y} stroke={EDGE_META[e.type].color} strokeWidth={5 * u} strokeLinecap="round" />
            {labels && (
              <g transform={`translate(${m.x} ${m.y})`}>
                <rect x={-30 * u} y={-11 * u} width={60 * u} height={22 * u} rx={3 * u} fill={EDGE_META[e.type].color} />
                <text textAnchor="middle" dy={5 * u} fontSize={14 * u} fill="#fff" fontFamily="JetBrains Mono" fontWeight={700}>
                  {fmt(e.length)}'
                </text>
              </g>
            )}
          </g>
        );
      })}
      {labels &&
        s.facets.map((f) => {
          const c = centroid(f.points);
          return (
            <g key={f.id} transform={`translate(${c.x} ${c.y})`} fontFamily="JetBrains Mono" textAnchor="middle">
              <text fontSize={18 * u} fontWeight={700} fill={showImage ? '#fff' : '#1b2638'} dy={-4 * u} paintOrder="stroke" stroke={showImage ? '#0c1424' : 'none'} strokeWidth={4 * u}>
                {f.name}
              </text>
              <text fontSize={14 * u} fill={showImage ? '#fff' : '#3a4659'} dy={14 * u} paintOrder="stroke" stroke={showImage ? '#0c1424' : 'none'} strokeWidth={4 * u}>
                {fmt(f.sloped, 0)} sf · {f.rise}/12
              </text>
            </g>
          );
        })}
    </svg>
  );
}
