import { useState } from 'react';
import { Link, useLocation, useParams } from 'wouter';
import { ArrowLeft, Pencil, Printer, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { Mark, Page } from '@/components/shell';
import { RoofDiagram } from '@/components/diagram';
import { Skeleton } from '@/components/ui/skeleton';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useDeleteReport, useReport } from '@/hooks/use-reports';
import { EDGE_META, fmt, pitchFactor, summarize } from '@/lib/roof';
import { cn } from '@/lib/utils';

export default function ReportView() {
  const { id } = useParams<{ id: string }>();
  const q = useReport(id);
  const del = useDeleteReport();
  const [, navigate] = useLocation();
  const [photo, setPhoto] = useState(true);
  const [confirm, setConfirm] = useState(false);

  if (q.isLoading) return <Page><div className="mx-auto max-w-5xl p-6 space-y-4"><Skeleton className="h-20" /><Skeleton className="aspect-square" /></div></Page>;
  if (q.isError || !q.data)
    return (
      <Page>
        <div className="mx-auto max-w-xl px-6 py-24 text-center">
          <Mark className="h-10 w-24 mx-auto text-muted-foreground" />
          <h1 className="mt-6 text-4xl font-bold tracking-tight">Report not on this device</h1>
          <p className="mt-3 text-muted-foreground">Reports live in the browser that made them. It may have been deleted.</p>
          <div className="mt-8 flex justify-center gap-3">
            <button onClick={() => q.refetch()} className="px-4 py-2.5 border border-border rounded-sm" data-testid="button-retry">Retry</button>
            <Link href="/reports" className="px-4 py-2.5 bg-secondary text-secondary-foreground rounded-sm font-semibold">All reports</Link>
          </div>
        </div>
      </Page>
    );

  const r = q.data;
  const s = summarize(r);
  const isSample = r.id === 'sample';
  const lengthTotals = s.edgeTotals.filter((e) => e.count);
  const dripEdge = (s.edgeTotals.find((e) => e.type === 'eave')?.length ?? 0) + (s.edgeTotals.find((e) => e.type === 'rake')?.length ?? 0);
  const ridgeCap = (s.edgeTotals.find((e) => e.type === 'ridge')?.length ?? 0) + (s.edgeTotals.find((e) => e.type === 'hip')?.length ?? 0);

  return (
    <Page>
      <div className="no-print mx-auto max-w-5xl px-4 sm:px-6 pt-6 flex flex-wrap items-center gap-2">
        <Link href="/reports" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mr-auto" data-testid="link-back"><ArrowLeft className="h-4 w-4" /> Reports</Link>
        <div className="flex border border-border rounded-sm overflow-hidden text-sm">
          {[['Photo', true], ['Line drawing', false]].map(([l, v]) => (
            <button key={String(l)} onClick={() => setPhoto(v as boolean)} className={cn('px-3 py-1.5', photo === v ? 'bg-secondary text-secondary-foreground' : 'hover:bg-muted')} data-testid={`button-view-${v ? 'photo' : 'lines'}`}>{l as string}</button>
          ))}
        </div>
        <Link href={isSample ? '/measure?sample=1' : `/measure?id=${r.id}`} className="inline-flex items-center gap-2 px-3 py-1.5 text-sm border border-border rounded-sm hover:bg-muted" data-testid="button-edit-report"><Pencil className="h-3.5 w-3.5" /> {isSample ? 'Try it yourself' : 'Edit'}</Link>
        {!isSample && <button onClick={() => setConfirm(true)} className="inline-flex items-center gap-2 px-3 py-1.5 text-sm border border-border rounded-sm hover:bg-destructive hover:text-destructive-foreground" data-testid="button-delete-report"><Trash2 className="h-3.5 w-3.5" /> Delete</button>}
        <button onClick={() => window.print()} className="inline-flex items-center gap-2 px-4 py-1.5 text-sm font-semibold bg-primary text-primary-foreground rounded-sm" data-testid="button-print"><Printer className="h-3.5 w-3.5" /> Print</button>
      </div>

      <article className="print-page mx-auto max-w-5xl my-6 sm:my-8 bg-card border border-border shadow-[0_40px_80px_-40px_hsl(218_48%_11%/.35)] rounded-sm">
        <header className="p-6 sm:p-10 border-b-4 border-foreground flex flex-wrap items-start justify-between gap-6">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-primary">Roof measurement report{isSample && ' · sample'}</p>
            <h1 className="mt-2 text-3xl sm:text-5xl font-extrabold tracking-[-0.035em] leading-[0.95]" data-testid="text-report-address">{r.address}</h1>
            <p className="mt-3 font-mono text-xs text-muted-foreground">Prepared {format(r.updatedAt, 'MMMM d, yyyy')} · Ref {r.id.toUpperCase()}</p>
          </div>
          <div className="flex items-center gap-2 text-foreground"><Mark className="h-6 w-14" /><span className="font-bold text-lg">RoofView</span></div>
        </header>

        <section className="grid grid-cols-2 md:grid-cols-4 border-b border-border">
          {[
            ['Total sloped area', `${fmt(s.totalArea, 0)} sf`],
            ['Squares', fmt(s.squares, 2)],
            ['Squares +10% waste', fmt(s.squares * 1.1, 2)],
            ['Predominant pitch', `${fmt(s.predominantPitch, 1)}/12`],
          ].map(([k, v], i) => (
            <div key={k} className={cn('p-5 sm:p-6 border-border', i % 2 === 0 && 'border-r', i < 2 && 'border-b md:border-b-0', i === 1 && 'md:border-r')}>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">{k}</p>
              <p className="mt-2 text-2xl sm:text-3xl font-bold tabular-nums tracking-tight" data-testid={`text-stat-${i}`}>{v}</p>
            </div>
          ))}
        </section>

        <section className="p-6 sm:p-10 border-b border-border">
          <div className={cn('rounded-sm overflow-hidden', !photo && 'blueprint bg-background')}>
            <RoofDiagram report={r} showImage={photo} className="w-full h-auto max-h-[70vh]" />
          </div>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs">
            {lengthTotals.map((e) => (
              <span key={e.type} className="inline-flex items-center gap-2"><span className="h-1.5 w-5 rounded-full" style={{ background: EDGE_META[e.type].color }} />{EDGE_META[e.type].label}</span>
            ))}
            <span className="ml-auto font-mono text-muted-foreground">Image: {r.imageLabel}</span>
          </div>
        </section>

        <section className="p-6 sm:p-10 grid md:grid-cols-[1.4fr_1fr] gap-10 border-b border-border">
          <div>
            <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">Facets</h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-sm font-mono">
                <thead><tr className="text-left text-[10px] uppercase tracking-widest text-muted-foreground border-b border-foreground"><th className="py-2">Facet</th><th>Pitch</th><th>Factor</th><th className="text-right">Plan sf</th><th className="text-right">Sloped sf</th></tr></thead>
                <tbody>
                  {s.facets.map((f) => (
                    <tr key={f.id} className="border-b border-dashed border-border" data-testid={`row-report-facet-${f.id}`}>
                      <td className="py-2 font-sans font-semibold">{f.name}</td><td>{f.rise}/12</td><td>{pitchFactor(f.rise).toFixed(3)}</td>
                      <td className="text-right tabular-nums">{fmt(f.plan)}</td><td className="text-right tabular-nums font-bold">{fmt(f.sloped)}</td>
                    </tr>
                  ))}
                  <tr className="font-bold"><td className="pt-3 font-sans">Total</td><td /><td /><td className="pt-3 text-right">{fmt(s.facets.reduce((a, f) => a + f.plan, 0))}</td><td className="pt-3 text-right">{fmt(s.totalArea)}</td></tr>
                </tbody>
              </table>
            </div>
          </div>
          <div>
            <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">Projected edge lengths</h2>
            {lengthTotals.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">No edges were marked.</p> : (
              <ul className="mt-3 font-mono text-sm">
                {lengthTotals.map((e) => (
                  <li key={e.type} className="flex items-center gap-3 py-2 border-b border-dashed border-border">
                    <span className="h-2 w-5 rounded-full" style={{ background: EDGE_META[e.type].color }} />
                    <span className="font-sans font-semibold flex-1">{EDGE_META[e.type].label} <span className="text-muted-foreground font-normal">×{e.count}</span></span>
                    <span className="tabular-nums font-bold">{fmt(e.length)} ft</span>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-5 grid grid-cols-2 gap-2 font-mono text-xs">
              <div className="bg-muted p-3 rounded-sm"><p className="text-muted-foreground">Drip edge (eave+rake)</p><p className="text-lg font-bold mt-1">{fmt(dripEdge)} ft</p></div>
              <div className="bg-muted p-3 rounded-sm"><p className="text-muted-foreground">Ridge cap (ridge+hip)</p><p className="text-lg font-bold mt-1">{fmt(ridgeCap)} ft</p></div>
            </div>
          </div>
        </section>

        <footer className="p-6 sm:p-10 text-xs text-muted-foreground grid sm:grid-cols-2 gap-4 font-mono">
          <p>Calibration: {r.calibration.feet} ft over {fmt(Math.hypot(r.calibration.a.x - r.calibration.b.x, r.calibration.a.y - r.calibration.b.y))} px ({fmt(s.fpp * 12, 3)} in/px). Edge lengths are horizontal projections from the overhead image; sloped area applies each facet's pitch factor.</p>
          <p>Traced by the contractor on a user-supplied image. Accuracy depends on image orthogonality and calibration. Verify critical dimensions in the field before ordering materials.</p>
        </footer>
      </article>

      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent className="rounded-sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this report?</AlertDialogTitle>
            <AlertDialogDescription>{r.address} will be removed from this browser. This cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => del.mutate(r.id, { onSuccess: () => navigate('/reports') })} data-testid="button-confirm-delete">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Page>
  );
}
