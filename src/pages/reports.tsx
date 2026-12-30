import { useState } from 'react';
import { Link } from 'wouter';
import { motion } from 'framer-motion';
import { ArrowRight, Pencil, Plus, Trash2 } from 'lucide-react';
import { Page } from '@/components/shell';
import { RoofDiagram } from '@/components/diagram';
import { Skeleton } from '@/components/ui/skeleton';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useDeleteReport, useReports } from '@/hooks/use-reports';
import { SAMPLE_REPORT, fmt, summarize, type RoofReport } from '@/lib/roof';
import { format } from 'date-fns';

function Card({ r, i, onDelete }: { r: RoofReport; i: number; onDelete?: () => void }) {
  const s = summarize(r);
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05, duration: 0.5 }}
      className="group bg-card border border-border rounded-sm overflow-hidden flex flex-col" data-testid={`card-report-${r.id}`}>
      <Link href={`/reports/${r.id}`} className="block relative aspect-[4/3] bg-background blueprint overflow-hidden">
        <RoofDiagram report={r} showImage={false} labels={false} className="absolute inset-0 h-full w-full p-4 transition-transform duration-700 group-hover:scale-105" />
        {r.id === 'sample' && <span className="absolute top-3 left-3 bg-primary text-primary-foreground font-mono text-[10px] uppercase tracking-[0.18em] px-2 py-1 rounded-sm">Sample</span>}
      </Link>
      <div className="p-4 flex-1 flex flex-col">
        <p className="font-bold leading-tight line-clamp-2" data-testid={`text-address-${r.id}`}>{r.address}</p>
        <p className="mt-1 font-mono text-xs text-muted-foreground">{format(r.updatedAt, 'MMM d, yyyy · h:mm a')}</p>
        <div className="mt-4 flex gap-6 font-mono text-sm">
          <div><span className="text-muted-foreground text-[10px] uppercase tracking-widest block">Area</span>{fmt(s.totalArea, 0)} sf</div>
          <div><span className="text-muted-foreground text-[10px] uppercase tracking-widest block">Squares</span>{fmt(s.squares, 2)}</div>
          <div><span className="text-muted-foreground text-[10px] uppercase tracking-widest block">Facets</span>{s.facets.length}</div>
        </div>
        <div className="mt-auto pt-4 flex gap-2">
          <Link href={`/reports/${r.id}`} className="flex-1 inline-flex items-center justify-center gap-2 bg-secondary text-secondary-foreground py-2 text-sm font-semibold rounded-sm" data-testid={`button-open-${r.id}`}>Open <ArrowRight className="h-3.5 w-3.5" /></Link>
          {onDelete && (
            <>
              <Link href={`/measure?id=${r.id}`} className="px-3 py-2 border border-border rounded-sm hover:bg-muted" aria-label="Edit" data-testid={`button-edit-${r.id}`}><Pencil className="h-4 w-4" /></Link>
              <button onClick={onDelete} className="px-3 py-2 border border-border rounded-sm hover:bg-destructive hover:text-destructive-foreground transition-colors" aria-label="Delete" data-testid={`button-delete-${r.id}`}><Trash2 className="h-4 w-4" /></button>
            </>
          )}
        </div>
      </div>
    </motion.div>
  );
}

export default function Reports() {
  const q = useReports();
  const del = useDeleteReport();
  const [target, setTarget] = useState<RoofReport | null>(null);
  return (
    <Page>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 sm:py-16">
        <div className="flex flex-wrap items-end justify-between gap-6 border-b border-foreground pb-6">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.25em] text-primary">Saved in this browser</p>
            <h1 className="mt-3 text-5xl sm:text-7xl font-extrabold tracking-[-0.045em] leading-[0.9]">Reports</h1>
          </div>
          <Link href="/measure" className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-5 py-3 font-semibold rounded-sm hover:-translate-y-0.5 transition-transform" data-testid="button-new-report"><Plus className="h-4 w-4" /> New measure</Link>
        </div>

        {q.isLoading ? (
          <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-80" />)}</div>
        ) : q.isError ? (
          <div className="mt-10 p-8 border border-destructive/40 rounded-sm">
            <p className="font-bold">Could not open local storage.</p>
            <p className="text-sm text-muted-foreground mt-1">{String((q.error as Error).message)}</p>
            <button onClick={() => q.refetch()} className="mt-4 px-4 py-2 border border-border rounded-sm" data-testid="button-retry">Retry</button>
          </div>
        ) : (
          <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {q.data!.map((r, i) => <Card key={r.id} r={r} i={i} onDelete={() => setTarget(r)} />)}
            {q.data!.length === 0 && (
              <div className="sm:col-span-2 border-2 border-dashed border-border rounded-sm p-10 flex flex-col justify-center blueprint">
                <h2 className="text-3xl font-bold tracking-tight">No roofs on file yet.</h2>
                <p className="mt-2 text-muted-foreground max-w-md">Reports you generate are saved here, on this device only. Start with your own photo or practice on the sample image.</p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link href="/measure" className="px-4 py-2.5 bg-secondary text-secondary-foreground font-semibold rounded-sm" data-testid="button-empty-measure">Measure a roof</Link>
                  <Link href="/measure?sample=1" className="px-4 py-2.5 border border-border font-semibold rounded-sm hover:bg-muted" data-testid="button-empty-sample">Try the sample image</Link>
                </div>
              </div>
            )}
            <Card r={SAMPLE_REPORT} i={q.data!.length} />
          </div>
        )}
      </div>
      <AlertDialog open={!!target} onOpenChange={(o) => !o && setTarget(null)}>
        <AlertDialogContent className="rounded-sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this report?</AlertDialogTitle>
            <AlertDialogDescription>{target?.address} and its photo will be removed from this browser. This cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Keep it</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => target && del.mutate(target.id)} data-testid="button-confirm-delete">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Page>
  );
}
