import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { Link, useLocation, useSearch } from 'wouter';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ExternalLink, FileText, ImageIcon, LoaderCircle, MapPin, Ruler, Trash2, Triangle, Undo2, Upload, X } from 'lucide-react';
import { Page } from '@/components/shell';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { useReport, useSaveReport } from '@/hooks/use-reports';
import { distance, validPolygon, type Point } from '@/lib/geometry';
import { EDGE_META, EDGE_TYPES, SAMPLE_IMAGE, centroid, fmt, summarize, uid, type Edge, type EdgeType, type Facet } from '@/lib/roof';
import { cn } from '@/lib/utils';

type Mode = 'calibrate' | 'facet' | EdgeType;
type Img = { src: string; w: number; h: number; label: string; sample: boolean };

function loadImage(src: string): Promise<{ w: number; h: number }> {
  return new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res({ w: i.naturalWidth, h: i.naturalHeight });
    i.onerror = () => rej(new Error('Could not read that image.'));
    i.src = src;
  });
}

export default function Measure() {
  const search = new URLSearchParams(useSearch());
  const editId = search.get('id') ?? undefined;
  const wantSample = search.get('sample') === '1';
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const existing = useReport(editId && editId !== 'sample' ? editId : undefined);
  const save = useSaveReport();

  const [address, setAddress] = useState('');
  const [img, setImg] = useState<Img | null>(null);
  const [aerialOutlines, setAerialOutlines] = useState<Point[][]>([]);
  const [aerialCoords, setAerialCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [aerialLoading, setAerialLoading] = useState(false);
  const [mode, setMode] = useState<Mode>('calibrate');
  const [calPts, setCalPts] = useState<Point[]>([]);
  const [calFeet, setCalFeet] = useState('');
  const [facets, setFacets] = useState<Facet[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [draft, setDraft] = useState<Point[]>([]);
  const [rise, setRise] = useState('');
  const [history, setHistory] = useState<{ kind: 'facet' | 'edge'; id: string }[]>([]);
  const [hover, setHover] = useState<Point | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const initRef = useRef<string | null>(null);

  async function searchAerial() {
    if (address.trim().length < 5) {
      toast({ title: 'Enter a full address', description: 'Include the street, city and state, or paste latitude, longitude.', variant: 'destructive' });
      return;
    }
    setAerialLoading(true);
    try {
      const response = await fetch('/api/roofview/aerial', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address: address.trim() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? 'Could not load aerial imagery.');
      const scene = data as { address: string; image: string; size: number; feet: number; lat: number; lon: number; outlines: Point[][] };
      reset();
      setAddress(scene.address);
      setImg({ src: scene.image, w: scene.size, h: scene.size, label: 'USGS NAIP aerial imagery', sample: false });
      setAerialOutlines(scene.outlines);
      setAerialCoords({ lat: scene.lat, lon: scene.lon });
      setCalPts([{ x: 0, y: scene.size / 2 }, { x: scene.size, y: scene.size / 2 }]);
      setCalFeet(String(scene.feet));
      setMode('facet');
      if (scene.outlines.length === 0) {
        toast({ title: 'Aerial loaded; no footprint found', description: 'Trace the roof manually. Building outlines are not available at every property.' });
      }
    } catch (error) {
      toast({ title: 'Aerial lookup failed', description: error instanceof Error ? error.message : 'Try again or upload your own photo.', variant: 'destructive' });
    } finally {
      setAerialLoading(false);
    }
  }

  function selectFootprint(points: Point[], event: RPointerEvent<SVGPolygonElement>) {
    event.stopPropagation();
    setDraft(points);
    setMode('facet');
    setRise('');
    setSelected(null);
    toast({ title: 'Building outline selected', description: 'Enter the measured rise per 12, then tap a corner or press Enter to add this facet.' });
  }

  useEffect(() => {
    if (existing.data && initRef.current !== existing.data.id) {
      const r = existing.data;
      initRef.current = r.id;
      setAddress(r.address);
      setImg({ src: r.image, w: r.imgW, h: r.imgH, label: r.imageLabel, sample: r.image === SAMPLE_IMAGE });
      setAerialOutlines([]);
      setCalPts([r.calibration.a, r.calibration.b]);
      setCalFeet(String(r.calibration.feet));
      setFacets(r.facets);
      setEdges(r.edges);
      setHistory([...r.facets.map((f) => ({ kind: 'facet' as const, id: f.id })), ...r.edges.map((e) => ({ kind: 'edge' as const, id: e.id }))]);
      setMode('facet');
    }
  }, [existing.data]);

  useEffect(() => {
    if (wantSample && !editId && initRef.current !== 'sample-img') {
      initRef.current = 'sample-img';
      useSample();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wantSample, editId]);

  const reset = () => {
    setCalPts([]); setCalFeet(''); setFacets([]); setEdges([]); setDraft([]); setHistory([]); setMode('calibrate'); setSelected(null);
  };

  async function useSample() {
    const d = await loadImage(SAMPLE_IMAGE).catch(() => ({ w: 1024, h: 1024 }));
    reset();
    setImg({ src: SAMPLE_IMAGE, ...d, label: 'RoofView sample aerial (illustrative)', sample: true });
    setAerialOutlines([]);
    setAerialCoords(null);
    if (!address) setAddress('Sample parcel — practice image');
  }

  function onFile(f: File | undefined) {
    if (!f) return;
    if (!f.type.startsWith('image/')) return void toast({ title: 'Not an image', description: 'Choose a JPG, PNG or WebP overhead photo.', variant: 'destructive' });
    const reader = new FileReader();
    reader.onload = async () => {
      const src = String(reader.result);
      try {
        const d = await loadImage(src);
        reset();
        setImg({ src, ...d, label: f.name, sample: false });
        setAerialOutlines([]);
        setAerialCoords(null);
      } catch (e) {
        toast({ title: 'Upload failed', description: (e as Error).message, variant: 'destructive' });
      }
    };
    reader.readAsDataURL(f);
  }

  const calibration = calPts.length === 2 && Number(calFeet) > 0 ? { a: calPts[0], b: calPts[1], feet: Number(calFeet) } : null;
  const stats = useMemo(() => (calibration ? summarize({ calibration, facets, edges }) : null), [calibration?.feet, calPts, facets, edges]); // eslint-disable-line react-hooks/exhaustive-deps
  const u = img ? Math.max(img.w, img.h) / 1000 : 1;
  const snap = 18 * u;

  function toImg(e: RPointerEvent<SVGSVGElement>): Point {
    const svg = e.currentTarget;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM()!.inverse());
    return { x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10 };
  }

  function closeFacet(pts = draft) {
    const r = Number(rise);
    if (!validPolygon(pts)) return void toast({ title: 'That outline does not close cleanly', description: 'Facets need 3+ corners and edges that do not cross. Undo a point and try again.', variant: 'destructive' });
    if (!rise.trim() || !Number.isFinite(r) || r < 0 || r > 36) return void toast({ title: 'Enter the measured pitch', description: 'Enter the roof’s rise in inches per 12 inches of horizontal run. Use 0 for a verified flat plane.', variant: 'destructive' });
    const f: Facet = { id: uid(), name: `F${facets.length + 1}`, points: pts, rise: r };
    setFacets((s) => [...s, f]);
    setHistory((h) => [...h, { kind: 'facet', id: f.id }]);
    setDraft([]);
  }

  function onClick(e: RPointerEvent<SVGSVGElement>) {
    if (!img) return;
    let p = toImg(e);
    // snap to existing vertices
    const verts = [...facets.flatMap((f) => f.points), ...edges.flatMap((x) => [x.a, x.b]), ...draft];
    const near = verts.find((v) => distance(v, p) < snap);
    if (mode === 'calibrate') {
      setCalPts((c) => (c.length >= 2 ? [p] : [...c, p]));
      return;
    }
    if (mode === 'facet') {
      if (draft.length >= 3 && distance(p, draft[0]) < snap) return void closeFacet();
      if (near) p = near;
      setDraft((d) => [...d, p]);
      return;
    }
    if (near) p = near;
    if (draft.length === 0) return void setDraft([p]);
    if (distance(draft[0], p) < 1) return;
    const ed: Edge = { id: uid(), type: mode, a: draft[0], b: p };
    setEdges((s) => [...s, ed]);
    setHistory((h) => [...h, { kind: 'edge', id: ed.id }]);
    setDraft([]);
  }

  function undo() {
    if (draft.length) return setDraft((d) => d.slice(0, -1));
    if (mode === 'calibrate' && calPts.length) return setCalPts((c) => c.slice(0, -1));
    const last = history[history.length - 1];
    if (!last) return;
    setHistory((h) => h.slice(0, -1));
    if (last.kind === 'facet') setFacets((s) => s.filter((f) => f.id !== last.id));
    else setEdges((s) => s.filter((x) => x.id !== last.id));
  }

  function remove(kind: 'facet' | 'edge', id: string) {
    if (kind === 'facet') setFacets((s) => s.filter((f) => f.id !== id));
    else setEdges((s) => s.filter((x) => x.id !== id));
    setHistory((h) => h.filter((x) => x.id !== id));
    if (selected === id) setSelected(null);
  }

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return;
      if ((e.metaKey || e.ctrlKey) && e.key === 'z') { e.preventDefault(); undoRef.current(); }
      if (e.key === 'Escape') setDraft([]);
      if (e.key === 'Enter') closeRef.current();
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);
  const undoRef = useRef(undo); undoRef.current = undo;
  const closeRef = useRef(() => { if (mode === 'facet' && draft.length >= 3) closeFacet(); });
  closeRef.current = () => { if (mode === 'facet' && draft.length >= 3) closeFacet(); };

  function generate() {
    if (!address.trim()) return void toast({ title: 'Add an address label', description: 'Reports are filed by address.', variant: 'destructive' });
    if (!img) return void toast({ title: 'No image yet', variant: 'destructive' });
    if (!calibration) return void toast({ title: 'Calibrate first', description: 'Mark two points and enter the known horizontal distance in feet.', variant: 'destructive' });
    if (!facets.length) return void toast({ title: 'Trace at least one facet', variant: 'destructive' });
    const now = Date.now();
    const id = editId && editId !== 'sample' ? editId : uid();
    save.mutate(
      { id, address: address.trim(), createdAt: existing.data?.createdAt ?? now, updatedAt: now, image: img.src, imageLabel: img.label, imgW: img.w, imgH: img.h, calibration, facets, edges },
      {
        onSuccess: (r) => navigate(`/reports/${r.id}`),
        onError: (e) => toast({ title: 'Could not save', description: String((e as Error).message), variant: 'destructive' }),
      },
    );
  }

  const step = !img ? 0 : !calibration ? 1 : !facets.length ? 2 : 3;
  const hint =
    mode === 'calibrate' ? (calPts.length < 2 ? `Tap point ${calPts.length + 1} of 2 on a span you know` : 'Enter the real horizontal distance between the marks')
    : mode === 'facet' ? (draft.length < 3 ? `Tap corners of one roof plane · ${draft.length} placed` : 'Tap the first corner or press Close to finish the facet')
    : draft.length ? `Tap the end of the ${EDGE_META[mode].label.toLowerCase()}` : `Tap the start of a ${EDGE_META[mode].label.toLowerCase()} segment`;

  if (editId && editId !== 'sample' && existing.isLoading) {
    return <Page><div className="mx-auto max-w-7xl p-6 grid lg:grid-cols-[1fr_22rem] gap-6"><Skeleton className="aspect-square" /><Skeleton className="h-96" /></div></Page>;
  }
  if (existing.isError) {
    return <Page><div className="mx-auto max-w-xl p-10 text-center"><h1 className="text-3xl font-bold">Report not found</h1><p className="mt-2 text-muted-foreground">It may have been deleted from this browser.</p><Link href="/measure" className="mt-6 inline-block text-primary font-semibold">Start a new measure</Link></div></Page>;
  }

  return (
    <Page>
      <div className="mx-auto max-w-[1500px] px-3 sm:px-6 py-5 sm:py-8">
        {/* Top bar */}
        <div className="flex flex-col lg:flex-row lg:items-end gap-4 justify-between">
          <div className="flex-1 max-w-2xl">
            <label className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Property address label</label>
            <div className="mt-1 flex gap-3 items-center border-b-2 border-border focus-within:border-primary transition-colors">
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') void searchAerial(); }}
                placeholder="e.g. 2207 Cottonwood Ct, Amarillo TX"
                className="min-w-0 flex-1 bg-transparent text-xl sm:text-3xl font-bold tracking-tight outline-none py-2 placeholder:text-muted-foreground/40 transition-colors"
                data-testid="input-address"
              />
              <button type="button" onClick={() => void searchAerial()} disabled={aerialLoading} className="inline-flex shrink-0 items-center gap-2 px-4 py-2 mb-1 bg-primary text-primary-foreground rounded-sm font-semibold text-sm disabled:opacity-60" data-testid="button-search-aerial">
                {aerialLoading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <MapPin className="h-4 w-4" />}
                <span className="hidden sm:inline">{aerialLoading ? 'Finding imagery…' : 'Find aerial'}</span>
              </button>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Free US address search and NAIP imagery · best coverage in the contiguous U.S. · no account or API key</p>
          </div>
          <ol className="flex gap-1 font-mono text-[11px] uppercase tracking-[0.15em]">
            {['Image', 'Scale', 'Facets', 'Report'].map((s, i) => (
              <li key={s} className={cn('px-3 py-2 border rounded-sm transition-colors', i < step ? 'bg-secondary text-secondary-foreground border-secondary' : i === step ? 'border-primary text-primary' : 'border-border text-muted-foreground')}>
                {i < step ? <Check className="inline h-3 w-3 mr-1 -mt-0.5" /> : `0${i + 1} `}{s}
              </li>
            ))}
          </ol>
        </div>

        <div className="mt-6 grid lg:grid-cols-[1fr_23rem] gap-5">
          {/* Canvas */}
          <div className="relative min-w-0">
            {!img ? (
              <div className="aspect-[4/3] sm:aspect-[16/10] border-2 border-dashed border-border bg-card blueprint grid place-items-center p-6 rounded-sm"
                onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); onFile(e.dataTransfer.files[0]); }}>
                <div className="text-center max-w-md">
                  <div className="mx-auto h-16 w-16 grid place-items-center bg-secondary text-secondary-foreground rounded-sm"><ImageIcon className="h-7 w-7" /></div>
                  <h2 className="mt-6 text-3xl font-bold tracking-tight">Start from straight overhead.</h2>
                  <p className="mt-3 text-muted-foreground">Upload a top-down (nadir) photo of the roof. Oblique shots distort lengths — the closer to straight down, the better the numbers.</p>
                  <div className="mt-8 flex flex-wrap justify-center gap-3">
                    <button onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-5 py-3 font-semibold rounded-sm hover:-translate-y-0.5 transition-transform" data-testid="button-upload">
                      <Upload className="h-4 w-4" /> Upload overhead photo
                    </button>
                    <button onClick={useSample} className="inline-flex items-center gap-2 border border-foreground/20 px-5 py-3 font-semibold rounded-sm hover:bg-muted transition-colors" data-testid="button-use-sample">
                      Use sample image
                    </button>
                  </div>
                  <p className="mt-4 font-mono text-[11px] text-muted-foreground">or drop an image here · stays in this browser</p>
                </div>
              </div>
            ) : (
              <div className="relative bg-secondary rounded-sm overflow-hidden">
                <svg
                  viewBox={`0 0 ${img.w} ${img.h}`}
                  className={cn('block w-full max-h-[78dvh] touch-manipulation select-none', 'cursor-crosshair')}
                  onPointerUp={onClick}
                  onPointerMove={(e) => setHover(toImg(e))}
                  onPointerLeave={() => setHover(null)}
                  data-testid="canvas-measure"
                >
                  <image href={img.src} width={img.w} height={img.h} />
                  {aerialOutlines.map((outline, i) => (
                    <polygon key={`footprint-${i}`} points={outline.map((p) => `${p.x},${p.y}`).join(' ')}
                      fill="#37d7f2" fillOpacity="0.17" stroke="#81edff" strokeWidth={2 * u} strokeDasharray={`${6 * u} ${4 * u}`}
                      className="cursor-pointer hover:fill-opacity-40"
                      role="button" tabIndex={0} aria-label={`Select building outline ${i + 1}`}
                      onPointerUp={(e) => selectFootprint(outline, e)}
                      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setDraft(outline); setMode('facet'); setRise(''); } }}
                    />
                  ))}
                  {facets.map((f) => {
                    const c = centroid(f.points);
                    const sf = stats?.facets.find((x) => x.id === f.id);
                    return (
                      <g key={f.id} onPointerUp={(e) => { if (mode !== 'facet' || draft.length === 0) { e.stopPropagation(); setSelected(f.id); } }}>
                        <polygon points={f.points.map((p) => `${p.x},${p.y}`).join(' ')} fill="#e8461e" fillOpacity={selected === f.id ? 0.45 : 0.22} stroke="#fff" strokeWidth={2 * u} strokeLinejoin="round" />
                        <text x={c.x} y={c.y} textAnchor="middle" fontFamily="JetBrains Mono" fontWeight={700} fontSize={18 * u} fill="#fff" paintOrder="stroke" stroke="#0c1424" strokeWidth={4 * u}>
                          {f.name}{sf ? ` ${fmt(sf.sloped, 0)}sf` : ''}
                        </text>
                      </g>
                    );
                  })}
                  {edges.map((x) => (
                    <line key={x.id} x1={x.a.x} y1={x.a.y} x2={x.b.x} y2={x.b.y} stroke={EDGE_META[x.type].color} strokeWidth={(selected === x.id ? 9 : 6) * u} strokeLinecap="round"
                      onPointerUp={(e) => { if (draft.length === 0) { e.stopPropagation(); setSelected(x.id); } }} />
                  ))}
                  {/* calibration */}
                  {calPts.length > 0 && (
                    <g>
                      {calPts.length === 2 && <line x1={calPts[0].x} y1={calPts[0].y} x2={calPts[1].x} y2={calPts[1].y} stroke="#fff" strokeWidth={2.5 * u} className="marching" />}
                      {calPts.map((p, i) => (
                        <g key={i} transform={`translate(${p.x} ${p.y})`} stroke="#fff" strokeWidth={2 * u} fill="none">
                          <circle r={10 * u} stroke="#0c1424" strokeWidth={5 * u} /><circle r={10 * u} />
                          <line x1={-18 * u} x2={18 * u} /><line y1={-18 * u} y2={18 * u} />
                        </g>
                      ))}
                      {calibration && (
                        <text x={(calPts[0].x + calPts[1].x) / 2} y={(calPts[0].y + calPts[1].y) / 2 - 14 * u} textAnchor="middle" fontFamily="JetBrains Mono" fontWeight={700} fontSize={18 * u} fill="#fff" paintOrder="stroke" stroke="#0c1424" strokeWidth={4 * u}>
                          {calibration.feet} ft
                        </text>
                      )}
                    </g>
                  )}
                  {/* draft */}
                  {draft.length > 0 && (
                    <g>
                      <polyline points={[...draft, ...(hover ? [hover] : [])].map((p) => `${p.x},${p.y}`).join(' ')} fill="none"
                        stroke={mode === 'facet' ? '#fff' : EDGE_META[mode as EdgeType]?.color ?? '#fff'} strokeWidth={2.5 * u} className="marching" />
                      {draft.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={(i === 0 && mode === 'facet' ? 9 : 6) * u} fill={i === 0 ? '#e8461e' : '#fff'} stroke="#0c1424" strokeWidth={2 * u} />)}
                    </g>
                  )}
                  {hover && <circle cx={hover.x} cy={hover.y} r={4 * u} fill="none" stroke="#fff" strokeWidth={1.5 * u} pointerEvents="none" />}
                </svg>
                {img.sample && (
                  <div className="absolute top-3 left-3 bg-primary text-primary-foreground font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.18em] px-3 py-1.5 rounded-sm">Sample image · not a real property</div>
                )}
                {aerialCoords && (
                  <div className="absolute top-3 left-3 flex flex-wrap gap-2">
                    <span className="bg-[hsl(218_48%_8%/.88)] text-white font-mono text-[10px] uppercase tracking-wider px-3 py-2 rounded-sm">USGS NAIP · public aerial</span>
                    {aerialOutlines.length > 0 && <span className="bg-[hsl(218_48%_8%/.88)] text-white font-mono text-[10px] uppercase tracking-wider px-3 py-2 rounded-sm">Tap a cyan outline to start</span>}
                  </div>
                )}
                <AnimatePresence mode="wait">
                  <motion.div key={hint} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}
                    className="absolute bottom-3 left-3 right-3 sm:right-auto bg-[hsl(218_48%_8%/.85)] backdrop-blur text-white font-mono text-xs px-3 py-2 rounded-sm pointer-events-none" data-testid="text-hint">
                    {hint}
                  </motion.div>
                </AnimatePresence>
              </div>
            )}
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ''; }} data-testid="input-file" />
            {img && (
              <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                <span className="font-mono text-xs text-muted-foreground truncate max-w-[50%]">{img.label} · {img.w}×{img.h}px</span>
                <span className="flex-1" />
                <button onClick={() => fileRef.current?.click()} className="px-3 py-1.5 border border-border rounded-sm hover:bg-muted" data-testid="button-replace-image">Replace image</button>
                {!img.sample && <button onClick={useSample} className="px-3 py-1.5 border border-border rounded-sm hover:bg-muted" data-testid="button-switch-sample">Use sample</button>}
              </div>
            )}
            {aerialCoords && (
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
                <button className="inline-flex items-center gap-1.5 underline underline-offset-4 hover:text-foreground" onClick={() => void navigator.clipboard.writeText(`${aerialCoords.lat.toFixed(5)}, ${aerialCoords.lon.toFixed(5)}`).then(() => toast({ title: 'Coordinates copied' })).catch(() => toast({ title: 'Copy the coordinates manually', description: `${aerialCoords.lat.toFixed(5)}, ${aerialCoords.lon.toFixed(5)}` }))}>
                  Copy coordinates for God’s Eye View
                </button>
                <a className="inline-flex items-center gap-1 underline underline-offset-4 hover:text-foreground" href="https://github.com/allerion-systems/gods-eye-view" target="_blank" rel="noreferrer">God’s Eye View source · MIT <ExternalLink className="h-3 w-3" /></a>
              </div>
            )}
          </div>

          {/* Panel */}
          <aside className={cn('space-y-4', !img && 'opacity-50 pointer-events-none')}>
            {/* Tools */}
            <div className="bg-card border border-border rounded-sm p-4">
              <div className="flex items-center justify-between">
                <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Tool</p>
                <button onClick={undo} className="inline-flex items-center gap-1.5 text-sm font-medium px-2.5 py-1 rounded-sm hover:bg-muted" data-testid="button-undo"><Undo2 className="h-3.5 w-3.5" /> Undo</button>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-1.5">
                {([['calibrate', 'Calibrate', Ruler], ['facet', 'Facet', Triangle]] as const).map(([m, l, I]) => (
                  <button key={m} onClick={() => { setMode(m); setDraft([]); }} data-testid={`button-mode-${m}`}
                    className={cn('flex items-center justify-center gap-2 py-2.5 text-sm font-semibold rounded-sm border transition-colors', mode === m ? 'bg-secondary text-secondary-foreground border-secondary' : 'border-border hover:bg-muted')}>
                    <I className="h-4 w-4" /> {l}
                  </button>
                ))}
              </div>
              <div className="mt-1.5 grid grid-cols-5 gap-1">
                {EDGE_TYPES.map((t) => (
                  <button key={t} onClick={() => { setMode(t); setDraft([]); }} data-testid={`button-mode-${t}`}
                    className={cn('py-2 text-[11px] font-semibold rounded-sm border transition-all', mode === t ? 'text-white border-transparent' : 'border-border hover:bg-muted')}
                    style={mode === t ? { background: EDGE_META[t].color } : { borderBottom: `3px solid ${EDGE_META[t].color}` }}>
                    {EDGE_META[t].label}
                  </button>
                ))}
              </div>

              <AnimatePresence initial={false}>
                {mode === 'calibrate' && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                    <div className="pt-4">
                      <label className="text-sm font-medium">Known horizontal distance</label>
                      <div className="mt-1.5 flex gap-2">
                        <div className="relative flex-1">
                          <Input type="number" inputMode="decimal" min="0" step="0.1" value={calFeet} onChange={(e) => setCalFeet(e.target.value)} placeholder="16" className="pr-9 font-mono" data-testid="input-calibration-feet" />
                          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-mono">ft</span>
                        </div>
                        {calPts.length > 0 && <button onClick={() => { setCalPts([]); }} className="px-3 text-sm border border-border rounded-sm hover:bg-muted" data-testid="button-reset-calibration">Reset</button>}
                      </div>
                      <p className="mt-2 text-xs text-muted-foreground">Points marked: {calPts.length}/2{calibration && stats ? ` · ${fmt(stats.fpp * 12, 2)} in per px` : ''}</p>
                      {calibration && (
                        <button onClick={() => setMode('facet')} className="mt-3 w-full py-2 text-sm font-semibold bg-primary text-primary-foreground rounded-sm" data-testid="button-calibration-done">Scale locked — trace facets</button>
                      )}
                    </div>
                  </motion.div>
                )}
                {mode === 'facet' && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                    <div className="pt-4">
                      <label className="text-sm font-medium">Rise per 12 for the next facet</label>
                      <div className="mt-1.5 flex gap-2">
                        <div className="relative flex-1">
                          <Input type="number" inputMode="decimal" min="0" max="36" step="0.5" value={rise} onChange={(e) => setRise(e.target.value)} placeholder="e.g. 5" className="pr-12 font-mono" data-testid="input-rise" />
                          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-mono">/12</span>
                        </div>
                        <button disabled={draft.length < 3} onClick={() => closeFacet()} className="px-4 text-sm font-semibold bg-primary text-primary-foreground rounded-sm disabled:opacity-40" data-testid="button-close-facet">Close</button>
                        {draft.length > 0 && <button onClick={() => setDraft([])} className="px-2.5 border border-border rounded-sm hover:bg-muted" aria-label="Cancel draft" data-testid="button-cancel-draft"><X className="h-4 w-4" /></button>}
                      </div>
                      {!calibration && <p className="mt-2 text-xs text-primary">Calibrate before areas can be computed.</p>}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Totals */}
            <div className="bg-secondary text-secondary-foreground rounded-sm p-4 grid grid-cols-2 gap-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/50">Sloped area</p>
                <p className="text-3xl font-bold tabular-nums" data-testid="text-total-area">{stats ? fmt(stats.totalArea, 0) : '—'}<span className="text-sm font-normal text-white/50"> sf</span></p>
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/50">Squares</p>
                <p className="text-3xl font-bold tabular-nums" data-testid="text-total-squares">{stats ? fmt(stats.squares, 2) : '—'}</p>
              </div>
            </div>

            {/* Lists */}
            <div className="bg-card border border-border rounded-sm divide-y divide-border">
              <div className="p-4">
                <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Facets · {facets.length}</p>
                {facets.length === 0 ? (
                  <p className="mt-2 text-sm text-muted-foreground">No planes yet. Pick Facet and tap each corner.</p>
                ) : (
                  <ul className="mt-2 space-y-1">
                    {facets.map((f) => {
                      const sf = stats?.facets.find((x) => x.id === f.id);
                      return (
                        <li key={f.id} onClick={() => setSelected(f.id)} className={cn('flex items-center gap-2 px-2 py-1.5 rounded-sm text-sm cursor-pointer', selected === f.id ? 'bg-muted' : 'hover:bg-muted/60')} data-testid={`row-facet-${f.id}`}>
                          <input value={f.name} onChange={(e) => setFacets((s) => s.map((x) => (x.id === f.id ? { ...x, name: e.target.value } : x)))} className="w-16 bg-transparent font-semibold outline-none" />
                          <input type="number" min="0" max="36" step="0.5" value={f.rise} onChange={(e) => setFacets((s) => s.map((x) => (x.id === f.id ? { ...x, rise: Math.max(0, Number(e.target.value) || 0) } : x)))}
                            className="w-12 bg-muted/60 font-mono text-xs px-1.5 py-0.5 rounded-sm outline-none" aria-label="Rise per 12" data-testid={`input-facet-rise-${f.id}`} />
                          <span className="font-mono text-xs text-muted-foreground">/12</span>
                          <span className="flex-1 text-right font-mono tabular-nums">{sf ? `${fmt(sf.sloped, 0)} sf` : '—'}</span>
                          <button onClick={(e) => { e.stopPropagation(); remove('facet', f.id); }} className="p-1 text-muted-foreground hover:text-destructive" aria-label="Remove facet" data-testid={`button-remove-facet-${f.id}`}><Trash2 className="h-3.5 w-3.5" /></button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
              <div className="p-4">
                <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Edges · {edges.length}</p>
                {edges.length === 0 ? (
                  <p className="mt-2 text-sm text-muted-foreground">Pick an edge type, then tap its two ends.</p>
                ) : (
                  <ul className="mt-2 space-y-1 max-h-52 overflow-auto">
                    {edges.map((x) => {
                      const se = stats?.edges.find((y) => y.id === x.id);
                      return (
                        <li key={x.id} onClick={() => setSelected(x.id)} className={cn('flex items-center gap-2 px-2 py-1.5 rounded-sm text-sm cursor-pointer', selected === x.id ? 'bg-muted' : 'hover:bg-muted/60')} data-testid={`row-edge-${x.id}`}>
                          <span className="h-2 w-5 rounded-full" style={{ background: EDGE_META[x.type].color }} />
                          <span className="font-medium">{EDGE_META[x.type].label}</span>
                          <span className="flex-1 text-right font-mono tabular-nums">{se ? `${fmt(se.length)} ft` : '—'}</span>
                          <button onClick={(e) => { e.stopPropagation(); remove('edge', x.id); }} className="p-1 text-muted-foreground hover:text-destructive" aria-label="Remove edge" data-testid={`button-remove-edge-${x.id}`}><Trash2 className="h-3.5 w-3.5" /></button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>

            <button onClick={generate} disabled={save.isPending} className="group w-full flex items-center justify-center gap-3 bg-primary text-primary-foreground py-4 font-bold rounded-sm hover:-translate-y-0.5 transition-transform disabled:opacity-60" data-testid="button-generate-report">
              <FileText className="h-4 w-4" /> {save.isPending ? 'Saving…' : editId && editId !== 'sample' ? 'Update report' : 'Generate report'}
            </button>
            <p className="text-xs text-muted-foreground text-center">Shortcuts: Ctrl/Cmd+Z undo · Enter close facet · Esc cancel</p>
          </aside>
        </div>
      </div>
    </Page>
  );
}
