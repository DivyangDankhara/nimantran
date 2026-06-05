"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import type { BatchDto } from "@nimantran/contracts";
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

/** Generate the print-ready PDFs. Guests work locally and must sign in (rendering is server-side). */
export function GeneratePanel({ projectId }: { projectId: string }) {
  const data = useProjectData();
  const guests = useGuestsList(projectId);
  const guestCount = guests.data?.guests.length ?? 0;

  if (data.mode === "local") return <GuestGenerateNotice guestCount={guestCount} />;
  return <RemoteGenerate projectId={projectId} guestCount={guestCount} />;
}

function GuestGenerateNotice({ guestCount }: { guestCount: number }) {
  return (
    <div className="space-y-3 rounded-xl border border-cream-300 bg-cream-50 p-5">
      <p className="font-medium text-maroon-900">Generate print-ready PDFs</p>
      <p className="text-sm text-stone-600">
        You&apos;re working locally, so your design and {guestCount} guest
        {guestCount === 1 ? "" : "s"} live only on this device. Rendering the print-ready CMYK PDFs
        runs on the server — <strong>sign in</strong> to generate, and your work is saved to your
        account first.
      </p>
      <p className="text-xs text-stone-400">
        One-tap guest generation (no account) is coming soon.
      </p>
    </div>
  );
}

/** Signed-in flow: enqueue a batch render and watch its progress; download the ZIP when ready. */
function RemoteGenerate({ projectId, guestCount }: { projectId: string; guestCount: number }) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const [activeBatchId, setActiveBatchId] = useState<string | null>(null);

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
