"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import type { BatchDto, GuestDto } from "@nimantran/contracts";
import { fetchEphemeralStatus, startEphemeralGenerate } from "@/lib/data/ephemeral-generate";
import { useGuestsList } from "@/lib/data/hooks";
import { useProjectData } from "@/lib/data/project-data";
import { useTRPC } from "@/lib/trpc";

const STATUS_LABEL: Record<BatchDto["status"], string> = {
  pending: "Queued…",
  running: "Rendering…",
  completed: "Ready",
  failed: "Failed",
};

function isActive(status: BatchDto["status"]): boolean {
  return status === "pending" || status === "running";
}

const EPHEMERAL_KEY = "nimantran.ephemeralBatchId";
const readStored = (key: string): string | null =>
  typeof localStorage !== "undefined" ? localStorage.getItem(key) : null;

/** Generate the print-ready PDFs. Guests work locally and must sign in (rendering is server-side). */
export function GeneratePanel({ projectId }: { projectId: string }) {
  const data = useProjectData();
  const guests = useGuestsList(projectId);
  const guestCount = guests.data?.guests.length ?? 0;

  if (data.mode === "local") return <GuestGenerate guests={guests.data?.guests ?? []} />;
  return <RemoteGenerate projectId={projectId} guestCount={guestCount} />;
}

function guestLabel(g: GuestDto): string {
  const first = Object.values(g.fieldValues).find((v) => v.trim().length > 0);
  return first ?? `Guest ${g.id.slice(0, 6)}`;
}

/** Guest flow: render on the server ephemerally (nothing saved). Render one, all, or download a ZIP. */
function GuestGenerate({ guests }: { guests: GuestDto[] }) {
  const [batchId, setBatchId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string>("");

  // Re-attach to an in-flight generation after a tab switch / reload (the worker keeps going).
  useEffect(() => {
    const saved = readStored(EPHEMERAL_KEY);
    if (saved) setBatchId(saved);
  }, []);

  const start = useMutation({
    mutationFn: (onlyGuestId?: string) => startEphemeralGenerate(onlyGuestId),
    onSuccess: (r) => {
      setError(null);
      setBatchId(r.batchId);
      localStorage.setItem(EPHEMERAL_KEY, r.batchId);
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Could not start generation."),
  });

  const status = useQuery({
    queryKey: ["ephemeral-status", batchId],
    queryFn: () => fetchEphemeralStatus(batchId ?? ""),
    enabled: batchId !== null,
    refetchInterval: (q) => (q.state.data?.status === "running" ? 1500 : false),
    retry: false,
  });

  // A stored batch that has expired/vanished → drop it so the panel resets cleanly.
  useEffect(() => {
    if (batchId && status.isError) {
      localStorage.removeItem(EPHEMERAL_KEY);
      setBatchId(null);
    }
  }, [batchId, status.isError]);

  const s = status.data ?? null;
  const pct = s && s.total > 0 ? Math.round(((s.rendered + s.failed) / s.total) * 100) : 0;
  const busy = start.isPending || s?.status === "running";
  const selectedId = selected || guests[0]?.id || "";

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-cream-300 bg-white p-4">
        <p className="text-sm font-medium text-maroon-900">Generate invitations</p>
        <p className="mt-1 text-xs text-stone-500">
          Renders on the server without saving. Download a single PDF, every PDF, or one ZIP.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            onClick={() => start.mutate(undefined)}
            disabled={busy || guests.length === 0}
            className="rounded-lg bg-maroon-700 px-4 py-2 text-sm font-medium text-cream-50 transition hover:bg-maroon-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {start.isPending ? "Starting…" : `Generate all (${String(guests.length)})`}
          </button>
          <span className="text-xs text-stone-400">or just one:</span>
          <select
            value={selectedId}
            onChange={(e) => setSelected(e.target.value)}
            disabled={busy || guests.length === 0}
            className="max-w-[14rem] rounded-lg border border-cream-300 px-2 py-2 text-sm"
          >
            {guests.length === 0 ? (
              <option value="">No guests yet</option>
            ) : (
              guests.map((g) => (
                <option key={g.id} value={g.id}>
                  {guestLabel(g)}
                </option>
              ))
            )}
          </select>
          <button
            onClick={() => start.mutate(selectedId)}
            disabled={busy || !selectedId}
            className="rounded-lg border border-cream-300 px-4 py-2 text-sm font-medium text-maroon-800 transition hover:bg-cream-100 disabled:opacity-50"
          >
            Render one
          </button>
        </div>
      </div>

      {error && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {s && (
        <div className="rounded-lg border border-maroon-300 bg-cream-50 px-4 py-3">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-maroon-900">
              {s.status === "completed" ? "Ready" : s.status === "failed" ? "Failed" : "Rendering…"}
            </span>
            <span className="text-xs text-stone-500">
              {s.rendered}/{s.total} rendered
              {s.failed > 0 ? ` · ${String(s.failed)} failed` : ""}
            </span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-cream-200">
            <div
              className={`h-full transition-all ${s.status === "failed" ? "bg-red-400" : "bg-maroon-600"}`}
              style={{ width: `${String(pct)}%` }}
            />
          </div>

          {s.status === "completed" && (
            <div className="mt-3 space-y-3">
              {s.downloadUrl && s.files.length > 1 && (
                <a
                  href={s.downloadUrl}
                  download
                  className="inline-block rounded-lg bg-gold-600 px-4 py-2 text-sm font-medium text-maroon-950 transition hover:bg-gold-500"
                >
                  Download all ({String(s.files.length)}) as ZIP
                </a>
              )}
              {s.files.length > 0 && (
                <ul className="divide-y divide-cream-200 overflow-hidden rounded-lg border border-cream-200 bg-white text-sm">
                  {s.files.map((f) => (
                    <li key={f.name} className="flex items-center justify-between px-3 py-2">
                      <span className="truncate text-stone-700">{f.name}</span>
                      <a
                        href={f.url}
                        download
                        className="ml-3 shrink-0 font-medium text-maroon-700 hover:underline"
                      >
                        Download
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}

      <p className="text-xs text-stone-400">
        These PDFs are temporary — download them now; they aren&apos;t saved to any account and are
        deleted automatically. Sign in if you want your work and history kept.
      </p>
    </div>
  );
}

/** Signed-in flow: enqueue a batch render and watch its progress; download the ZIP when ready. */
function RemoteGenerate({ projectId, guestCount }: { projectId: string; guestCount: number }) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const [activeBatchId, setActiveBatchId] = useState<string | null>(null);
  const activeKey = `nimantran.activeBatch.${projectId}`;

  // Keep watching the running batch across tab switches / reloads.
  useEffect(() => {
    const saved = readStored(activeKey);
    if (saved) setActiveBatchId(saved);
  }, [activeKey]);

  const batches = useQuery(trpc.batches.list.queryOptions({ projectId }));

  const status = useQuery(
    trpc.batches.status.queryOptions(
      { batchId: activeBatchId ?? "" },
      {
        enabled: activeBatchId !== null,
        refetchInterval: (query) =>
          isActive(query.state.data?.status ?? "running") ? 1500 : false,
      },
    ),
  );

  // When the active batch settles, refresh the history (download link, final counts).
  const settled = status.data && !isActive(status.data.status);
  useEffect(() => {
    if (settled) {
      void queryClient.invalidateQueries({ queryKey: trpc.batches.list.queryKey({ projectId }) });
    }
  }, [settled, queryClient, trpc, projectId]);

  const enqueue = useMutation(
    trpc.batches.enqueue.mutationOptions({
      onSuccess: (batch) => {
        setActiveBatchId(batch.id);
        localStorage.setItem(activeKey, batch.id);
        void queryClient.invalidateQueries({ queryKey: trpc.batches.list.queryKey({ projectId }) });
      },
    }),
  );

  const active = status.data ?? null;
  const history = (batches.data ?? []).filter((b) => b.id !== active?.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-4">
        <button
          onClick={() => enqueue.mutate({ projectId })}
          disabled={
            enqueue.isPending || guestCount === 0 || (active ? isActive(active.status) : false)
          }
          className="rounded-lg bg-maroon-700 px-5 py-2.5 text-sm font-medium text-cream-50 transition hover:bg-maroon-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {enqueue.isPending
            ? "Starting…"
            : `Generate ${String(guestCount)} invitation${guestCount === 1 ? "" : "s"}`}
        </button>
        <span className="text-xs text-stone-500">
          Renders one print-ready PDF per guest, then bundles them into a ZIP.
        </span>
      </div>

      {enqueue.isError && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
          {enqueue.error.message}
        </p>
      )}

      {active && <BatchCard batch={active} highlight />}

      {history.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium text-stone-600">Earlier runs</h3>
          {history.map((b) => (
            <BatchCard key={b.id} batch={b} />
          ))}
        </div>
      )}
    </div>
  );
}

function BatchCard({ batch, highlight = false }: { batch: BatchDto; highlight?: boolean }) {
  const done = batch.renderedCount + batch.failedCount;
  const pct = batch.totalCount > 0 ? Math.round((done / batch.totalCount) * 100) : 0;

  return (
    <div
      className={`rounded-lg border px-4 py-3 ${
        highlight ? "border-maroon-300 bg-cream-50" : "border-cream-300"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-maroon-900">{STATUS_LABEL[batch.status]}</span>
        <span className="text-xs text-stone-500">
          {batch.renderedCount}/{batch.totalCount} rendered
          {batch.failedCount > 0 ? ` · ${String(batch.failedCount)} failed` : ""}
        </span>
      </div>

      <div className="mt-2 h-2 overflow-hidden rounded-full bg-cream-200">
        <div
          className={`h-full transition-all ${batch.status === "failed" ? "bg-red-400" : "bg-maroon-600"}`}
          style={{ width: `${String(pct)}%` }}
        />
      </div>

      {batch.downloadUrl && (
        <a
          href={batch.downloadUrl}
          download
          className="mt-3 inline-block rounded-lg bg-gold-600 px-4 py-2 text-sm font-medium text-maroon-950 transition hover:bg-gold-500"
        >
          Download ZIP
        </a>
      )}
      {batch.status === "failed" && batch.renderedCount === 0 && (
        <p className="mt-2 text-xs text-red-600">All renders failed — check the worker logs.</p>
      )}
    </div>
  );
}
