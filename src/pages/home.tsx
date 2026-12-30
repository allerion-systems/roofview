import { Link } from 'wouter';
import { motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Crosshair, FileText, HardDrive, Ruler, Spline, Triangle } from 'lucide-react';
import { Logo, Mark, Nav } from '@/components/shell';
import { EDGE_META, EDGE_TYPES, SAMPLE_IMAGE, SAMPLE_REPORT, fmt, summarize } from '@/lib/roof';

const BASE = import.meta.env.BASE_URL;
const sample = summarize(SAMPLE_REPORT);
const ease = [0.22, 1, 0.36, 1] as const;

const STEPS = [
  { icon: Crosshair, k: '01', t: 'Bring the overhead', d: 'Drop in a top-down photo from your drone, your plans, or any imagery you are licensed to use. Label it with the property address.' },
  { icon: Ruler, k: '02', t: 'Set the scale', d: 'Tap two points you know the horizontal distance between — a garage door, a measured eave — and type the feet. Every pixel now has a price.' },
  { icon: Triangle, k: '03', t: 'Trace the planes', d: 'Outline each facet, enter its rise per 12, and RoofView converts plan area into true sloped square footage.' },
  { icon: Spline, k: '04', t: 'Mark the edges', d: 'Ridge, hip, valley, eave, rake. Each segment is color-coded and summed for drip edge, ridge cap and ice-and-water lines.' },
];

export default function Home() {
  return (
    <div className="min-h-[100dvh] bg-background grain overflow-x-hidden">
      {/* HERO */}
      <section className="relative bg-[hsl(218_48%_8%)] text-[hsl(40_33%_95%)] overflow-hidden">
        <Nav dark />
        <motion.img
          src={`${BASE}hero-aerial.jpg`}
          alt="Aerial view of a house with roof measurement annotations"
          className="absolute inset-0 h-full w-full object-cover"
          initial={{ scale: 1.25, opacity: 0 }}
          animate={{ scale: 1.02, opacity: 0.55 }}
          transition={{ duration: 3.2, ease }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[hsl(218_48%_8%/.3)] via-[hsl(218_48%_8%/.55)] to-[hsl(218_48%_8%)]" />
        <div className="absolute inset-0 blueprint-dark" />
        <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-[hsl(12_88%_52%/.18)] to-transparent scanline pointer-events-none" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 pt-20 sm:pt-28 pb-20 min-h-[88dvh] flex flex-col justify-end">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.9, ease }} className="font-mono text-xs tracking-[0.25em] uppercase text-[hsl(12_88%_62%)] flex items-center gap-3">
            <span className="h-px w-10 bg-current" /> Altitude 400 ft · Nadir view · Scale locked
          </motion.div>
          <h1 className="mt-6 font-sans font-extrabold tracking-[-0.045em] leading-[0.86] text-[15vw] sm:text-[11vw] lg:text-[9.5rem]">
            {['Fly over.', 'Measure.', 'Get paid.'].map((w, i) => (
              <motion.span key={w} className="block" initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 + i * 0.14, duration: 1, ease }}>
                {i === 2 ? <span className="font-serif italic font-normal tracking-normal text-[hsl(12_88%_58%)]">{w}</span> : w}
              </motion.span>
            ))}
          </h1>
          <div className="mt-10 grid md:grid-cols-[1fr_auto] gap-8 items-end">
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1, duration: 1 }} className="max-w-xl text-lg sm:text-xl text-white/75 leading-relaxed">
              RoofView turns a bird's-eye photo into facet areas, squares and edge lengths an adjuster can read — traced by you, in your browser, in about the time it takes to climb a ladder.
            </motion.p>
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.25, duration: 0.8, ease }} className="flex flex-wrap gap-3">
              <Link href="/measure" data-testid="button-hero-measure" className="group inline-flex items-center gap-3 bg-primary text-primary-foreground px-6 py-4 font-semibold rounded-sm hover:-translate-y-0.5 transition-transform">
                Measure a roof <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link href="/reports/sample" data-testid="button-hero-sample" className="inline-flex items-center gap-2 border border-white/25 px-6 py-4 font-semibold rounded-sm hover:bg-white/10 transition-colors">
                Open the sample report
              </Link>
            </motion.div>
          </div>
        </div>
        {/* Readout strip */}
        <div className="relative border-t border-white/10 overflow-hidden">
          <div className="marquee flex w-max gap-12 py-4 font-mono text-xs uppercase tracking-[0.2em] text-white/55 whitespace-nowrap">
            {Array.from({ length: 2 }).map((_, k) => (
              <div key={k} className="flex gap-12">
                <span>Total sloped area <b className="text-white">{fmt(sample.totalArea, 0)} sf</b></span>
                <span>Squares <b className="text-white">{fmt(sample.squares, 2)}</b></span>
                <span>Predominant pitch <b className="text-white">{fmt(sample.predominantPitch, 0)}/12</b></span>
                {sample.edgeTotals.filter((e) => e.count).map((e) => (
                  <span key={e.type}>{EDGE_META[e.type].label} <b style={{ color: EDGE_META[e.type].color }}>{fmt(e.length)} ft</b></span>
                ))}
                <span>Facets <b className="text-white">{sample.facets.length}</b></span>
                <span>Stored locally <b className="text-white">IndexedDB</b></span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* REVEAL */}
      <section className="relative py-24 sm:py-32 blueprint">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 grid lg:grid-cols-[0.9fr_1.1fr] gap-14 items-center">
          <div>
            <p className="font-mono text-xs tracking-[0.25em] uppercase text-primary">The geometry was always there</p>
            <h2 className="mt-5 text-5xl sm:text-6xl font-extrabold tracking-[-0.04em] leading-[0.95]">
              A roof is four to forty <span className="font-serif italic font-normal">planes</span> pretending to be one shape.
            </h2>
            <p className="mt-6 text-lg text-muted-foreground max-w-lg leading-relaxed">
              From above, a hip roof is a rectangle. With a scale and a pitch, it becomes four facets, one ridge, four hips and two hundred feet of eave — every number an estimate needs.
            </p>
            <dl className="mt-10 grid grid-cols-2 gap-px bg-border border border-border">
              {[
                ['Sloped area', `${fmt(sample.totalArea, 0)} sf`],
                ['Squares', fmt(sample.squares, 2)],
                ['Ridge', `${fmt(sample.edgeTotals[0].length)} ft`],
                ['Hips', `${fmt(sample.edgeTotals[1].length)} ft`],
              ].map(([k, v]) => (
                <div key={k} className="bg-card p-5">
                  <dt className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">{k}</dt>
                  <dd className="mt-2 text-3xl font-bold tracking-tight tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
          <motion.div initial={{ opacity: 0, scale: 0.94 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true, margin: '-100px' }} transition={{ duration: 1.2, ease }} className="relative">
            <div className="relative aspect-square overflow-hidden rounded-sm shadow-[0_40px_80px_-30px_hsl(218_48%_11%/.5)]">
              <img src={SAMPLE_IMAGE} alt="Sample overhead photo of a hip roof" className="absolute inset-0 h-full w-full object-cover" />
              <svg viewBox="0 0 1024 1024" className="absolute inset-0 h-full w-full">
                <rect width="1024" height="1024" fill="#0c1424" opacity="0.2" />
                {SAMPLE_REPORT.facets.map((f, i) => (
                  <motion.polygon key={f.id} points={f.points.map((p) => `${p.x},${p.y}`).join(' ')} fill="#e8461e" stroke="#fff" strokeWidth="2"
                    initial={{ fillOpacity: 0, opacity: 0 }} whileInView={{ fillOpacity: 0.12 + i * 0.07, opacity: 1 }} viewport={{ once: true }} transition={{ delay: 0.6 + i * 0.25, duration: 0.8 }} />
                ))}
                {SAMPLE_REPORT.edges.map((e, i) => (
                  <motion.line key={e.id} x1={e.a.x} y1={e.a.y} x2={e.b.x} y2={e.b.y} stroke={EDGE_META[e.type].color} strokeWidth="6" strokeLinecap="round"
                    initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ delay: 1.4 + i * 0.12, duration: 0.7, ease }} />
                ))}
                {[SAMPLE_REPORT.calibration.a, SAMPLE_REPORT.calibration.b].map((p, i) => (
                  <g key={i} transform={`translate(${p.x} ${p.y - 40})`}>
                    <circle r="9" fill="none" stroke="#fff" strokeWidth="2" />
                    <line x1="-16" x2="16" stroke="#fff" strokeWidth="2" /><line y1="-16" y2="16" stroke="#fff" strokeWidth="2" />
                  </g>
                ))}
                <line x1="245" y1="253" x2="790" y2="253" stroke="#fff" strokeWidth="2" strokeDasharray="8 6" />
                <rect x="458" y="236" width="108" height="34" rx="3" fill="#fff" />
                <text x="512" y="259" textAnchor="middle" fontFamily="JetBrains Mono" fontWeight="700" fontSize="18" fill="#0c1424">54.5 ft</text>
              </svg>
            </div>
            <div className="absolute -bottom-5 -left-3 sm:-left-6 bg-secondary text-secondary-foreground font-mono text-[11px] uppercase tracking-[0.18em] px-4 py-3 rounded-sm">
              Sample image · illustrative parcel
            </div>
          </motion.div>
        </div>
      </section>

      {/* STEPS */}
      <section className="py-24 sm:py-32 border-t border-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 className="text-5xl sm:text-7xl font-extrabold tracking-[-0.045em] leading-[0.9] max-w-3xl">
              Four passes.<br /><span className="text-muted-foreground">One report.</span>
            </h2>
            <Link href="/measure" className="font-mono text-sm uppercase tracking-[0.18em] inline-flex items-center gap-2 text-primary hover:gap-3 transition-all" data-testid="link-steps-measure">
              Open the tool <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-16 grid md:grid-cols-2 lg:grid-cols-4 border-t border-foreground">
            {STEPS.map((s, i) => (
              <motion.div key={s.k} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1, duration: 0.8, ease }}
                className="group relative pt-8 pb-10 pr-6 lg:border-r border-border last:border-r-0 lg:[&:not(:first-child)]:pl-6">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm text-muted-foreground">{s.k}</span>
                  <s.icon className="h-5 w-5 text-primary transition-transform duration-500 group-hover:rotate-45" />
                </div>
                <h3 className="mt-10 text-2xl font-bold tracking-tight">{s.t}</h3>
                <p className="mt-3 text-muted-foreground leading-relaxed">{s.d}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* EDGE VOCABULARY */}
      <section className="py-24 sm:py-32 bg-secondary text-secondary-foreground relative overflow-hidden">
        <div className="absolute inset-0 blueprint-dark" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 grid lg:grid-cols-[1fr_1.2fr] gap-16">
          <div>
            <p className="font-mono text-xs tracking-[0.25em] uppercase text-[hsl(12_88%_62%)]">Field vocabulary</p>
            <h2 className="mt-5 text-5xl sm:text-6xl font-extrabold tracking-[-0.04em] leading-[0.95]">Every line has a job on the estimate.</h2>
            <p className="mt-6 text-white/65 text-lg max-w-md">Drip edge runs the eaves and rakes. Ridge cap rides the ridges and hips. Ice and water shield lines the valleys. RoofView keeps them separate so your line items do too.</p>
            <svg viewBox="0 0 400 220" className="mt-10 w-full max-w-md">
              <polygon points="20,200 380,200 300,60 100,60" fill="hsl(40 33% 95% / .05)" />
              <motion.line x1="100" y1="60" x2="300" y2="60" stroke={EDGE_META.ridge.color} strokeWidth="5" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ duration: 1 }} />
              <motion.line x1="20" y1="200" x2="100" y2="60" stroke={EDGE_META.hip.color} strokeWidth="5" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ delay: 0.3, duration: 1 }} />
              <motion.line x1="380" y1="200" x2="300" y2="60" stroke={EDGE_META.hip.color} strokeWidth="5" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ delay: 0.4, duration: 1 }} />
              <motion.line x1="20" y1="200" x2="380" y2="200" stroke={EDGE_META.eave.color} strokeWidth="5" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ delay: 0.6, duration: 1 }} />
              <motion.line x1="200" y1="200" x2="200" y2="120" stroke={EDGE_META.valley.color} strokeWidth="5" strokeDasharray="2 0" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ delay: 0.8, duration: 1 }} />
            </svg>
          </div>
          <ul className="divide-y divide-white/10 border-y border-white/10 self-start">
            {EDGE_TYPES.map((t, i) => (
              <motion.li key={t} initial={{ opacity: 0, x: 30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08, duration: 0.7, ease }}
                className="group grid grid-cols-[auto_1fr] sm:grid-cols-[3rem_10rem_1fr] gap-x-6 gap-y-1 py-6 items-baseline">
                <span className="font-mono text-xs text-white/40">0{i + 1}</span>
                <span className="text-3xl font-bold tracking-tight flex items-center gap-3">
                  <span className="h-1.5 w-8 rounded-full transition-all duration-500 group-hover:w-14" style={{ background: EDGE_META[t].color }} />
                  {EDGE_META[t].label}
                </span>
                <span className="col-span-2 sm:col-span-1 text-white/60">{EDGE_META[t].note}</span>
              </motion.li>
            ))}
          </ul>
        </div>
      </section>

      {/* REPORT PREVIEW */}
      <section className="py-24 sm:py-32 relative">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 grid lg:grid-cols-[1.15fr_0.85fr] gap-14 items-center">
          <Link href="/reports/sample" data-testid="link-sample-preview" className="group block relative">
            <div className="bg-card border border-border p-6 sm:p-8 rotate-[-1.5deg] transition-transform duration-700 group-hover:rotate-0 shadow-[0_50px_100px_-40px_hsl(218_48%_11%/.45)]">
              <div className="flex items-start justify-between border-b border-border pb-4">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Roof measurement report</p>
                  <p className="mt-1 text-lg font-bold">{SAMPLE_REPORT.address}</p>
                </div>
                <Mark className="h-5 w-11 text-foreground" />
              </div>
              <div className="grid sm:grid-cols-[1fr_12rem] gap-6 pt-6">
                <div className="blueprint bg-background aspect-[4/3] grid place-items-center">
                  <RoofMini />
                </div>
                <div className="space-y-3 font-mono text-sm">
                  {[['Area', `${fmt(sample.totalArea, 0)} sf`], ['Squares', fmt(sample.squares, 2)], ['Pitch', `${fmt(sample.predominantPitch, 0)}/12`], ['Eaves', `${fmt(sample.edgeTotals[3].length)} ft`]].map(([k, v]) => (
                    <div key={k} className="flex justify-between border-b border-dashed border-border pb-2"><span className="text-muted-foreground">{k}</span><b>{v}</b></div>
                  ))}
                </div>
              </div>
            </div>
            <span className="absolute -top-4 right-4 bg-primary text-primary-foreground font-mono text-[11px] uppercase tracking-[0.18em] px-3 py-2 rounded-sm">Click to open</span>
          </Link>
          <div>
            <FileText className="h-8 w-8 text-primary" />
            <h2 className="mt-6 text-5xl sm:text-6xl font-extrabold tracking-[-0.04em] leading-[0.95]">A page an adjuster can <span className="font-serif italic font-normal">sign off</span> on.</h2>
            <p className="mt-6 text-lg text-muted-foreground leading-relaxed">Diagram, facet-by-facet areas, pitch factors, squares and projected edge lengths on one printable sheet. Your calibration is printed right on it, so the math is never a black box.</p>
            <Link href="/reports/sample" className="mt-8 inline-flex items-center gap-3 font-semibold border-b-2 border-primary pb-1 hover:gap-4 transition-all" data-testid="link-sample-report">
              Read the sample report <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* PRIVACY + NEIGHBORHOOD */}
      <section className="relative overflow-hidden text-[hsl(40_33%_95%)]">
        <img src={`${BASE}neighborhood.jpg`} alt="Aerial view of neighborhood rooftops" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-[hsl(218_48%_8%/.78)]" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 py-28 sm:py-36 grid md:grid-cols-2 gap-12">
          <div>
            <HardDrive className="h-8 w-8 text-[hsl(12_88%_62%)]" />
            <h2 className="mt-6 text-5xl sm:text-6xl font-extrabold tracking-[-0.04em] leading-[0.95]">Nothing leaves your truck.</h2>
          </div>
          <div className="space-y-5 text-lg text-white/75 leading-relaxed self-end">
            <p>No account, paid key, or per-report fee. Address searches request public imagery and building outlines from government data services. Saved reports and uploaded photos remain in this browser's IndexedDB until you delete them.</p>
            <p className="font-mono text-sm text-white/50">RoofView can suggest a building footprint. You confirm the roof planes and enter measured pitch; no automatic pitch is invented.</p>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-28 sm:py-40 blueprint">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 text-center">
          <Mark className="h-16 w-36 mx-auto text-foreground" animate />
          <h2 className="mt-10 text-6xl sm:text-8xl font-extrabold tracking-[-0.05em] leading-[0.88]">Next roof's <span className="font-serif italic font-normal text-primary">already</span> waiting.</h2>
          <div className="mt-12 flex flex-wrap justify-center gap-3">
            <Link href="/measure" className="inline-flex items-center gap-3 bg-primary text-primary-foreground px-7 py-4 font-semibold rounded-sm hover:-translate-y-0.5 transition-transform" data-testid="button-cta-measure">
              Start measuring <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/measure?sample=1" className="inline-flex items-center gap-2 border border-foreground/20 px-7 py-4 font-semibold rounded-sm hover:bg-muted transition-colors" data-testid="button-cta-sample-image">
              Practice on the sample image
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 flex flex-wrap items-center justify-between gap-6">
          <Logo />
          <p className="font-mono text-xs text-muted-foreground">Measurements depend on your image and calibration. Verify on site before ordering.</p>
        </div>
      </footer>
    </div>
  );
}

function RoofMini() {
  return (
    <svg viewBox="200 250 640 440" className="w-full h-full p-4">
      {SAMPLE_REPORT.facets.map((f) => (
        <polygon key={f.id} points={f.points.map((p) => `${p.x},${p.y}`).join(' ')} fill="#e8461e" fillOpacity="0.1" stroke="#1b2638" strokeWidth="2" />
      ))}
      {SAMPLE_REPORT.edges.map((e) => (
        <line key={e.id} x1={e.a.x} y1={e.a.y} x2={e.b.x} y2={e.b.y} stroke={EDGE_META[e.type].color} strokeWidth="6" strokeLinecap="round" />
      ))}
    </svg>
  );
}
