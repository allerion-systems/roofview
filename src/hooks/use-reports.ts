import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { SAMPLE_REPORT, type RoofReport } from '@/lib/roof';

const DB = 'roofview';
const STORE = 'reports';

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE, { keyPath: 'id' });
    };
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await open();
  return new Promise((res, rej) => {
    const r = fn(db.transaction(STORE, mode).objectStore(STORE));
    r.onsuccess = () => res(r.result as T);
    r.onerror = () => rej(r.error);
  });
}

export function useReports() {
  return useQuery({
    queryKey: ['reports'],
    queryFn: async () => {
      const all = await tx<RoofReport[]>('readonly', (s) => s.getAll());
      return all.sort((a, b) => b.updatedAt - a.updatedAt);
    },
  });
}

export function useReport(id: string | undefined) {
  return useQuery({
    queryKey: ['report', id],
    enabled: !!id,
    queryFn: async () => {
      if (id === 'sample') return SAMPLE_REPORT;
      const r = await tx<RoofReport | undefined>('readonly', (s) => s.get(id!));
      if (!r) throw new Error('Report not found in this browser.');
      return r;
    },
  });
}

export function useSaveReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (r: RoofReport) => {
      await tx('readwrite', (s) => s.put(r));
      return r;
    },
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ['reports'] });
      qc.setQueryData(['report', r.id], r);
    },
  });
}

export function useDeleteReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await tx('readwrite', (s) => s.delete(id));
      return id;
    },
    onSuccess: (id) => {
      qc.invalidateQueries({ queryKey: ['reports'] });
      qc.removeQueries({ queryKey: ['report', id] });
    },
  });
}
