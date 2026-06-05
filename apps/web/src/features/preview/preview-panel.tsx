"use client";

import { useQuery } from "@tanstack/react-query";
import dynamic from "next/dynamic";
import { useState } from "react";
import type { GuestDto } from "@nimantran/contracts";
import { useTRPC } from "@/lib/trpc";

const CardPreview = dynamic(() => import("./card-preview").then((m) => m.CardPreview), {
  ssr: false,
  loading: () => <p className="text-stone-500">Loading preview…</p>,
});

function guestLabel(g: GuestDto): string {
  return (
    g.fieldValues.guest_name ||
    g.fieldValues.name ||
    Object.values(g.fieldValues)[0] ||
    `Guest ${g.id.slice(0, 6)}`
  );
}

/** Live single-guest preview — the manifest with a guest's values substituted (docs/engineering/03). */
export function PreviewPanel({ projectId }: { projectId: string }) {
  const trpc = useTRPC();
  const editor = useQuery(trpc.editor.load.queryOptions({ projectId }));
  const guests = useQuery(trpc.guests.list.queryOptions({ projectId }));
  const [guestId, setGuestId] = useState<string | null>(null);

  if (editor.isPending || guests.isPending) return <p className="text-stone-500">Loading…</p>;

  const cards = editor.data?.cards ?? [];
  if (cards.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-cream-300 px-4 py-8 text-center text-stone-500">
        Upload a template and add fields in the Design tab first.
      </p>
    );
  }

  const list = guests.data?.guests ?? [];
  const selected = list.find((g) => g.id === guestId) ?? list[0] ?? null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="text-sm text-stone-600">Preview guest:</label>
        <select
          value={selected?.id ?? ""}
          onChange={(e) => setGuestId(e.target.value)}
          disabled={list.length === 0}
          className="rounded border border-cream-300 px-2 py-1 text-sm"
        >
          {list.length === 0 ? (
            <option value="">No guests yet</option>
          ) : (
            list.map((g) => (
              <option key={g.id} value={g.id}>
                {guestLabel(g)}
              </option>
            ))
          )}
        </select>
      </div>

      <div className="flex flex-wrap gap-6">
        {cards.map((card, i) => (
          <div key={card.id} className="space-y-1">
            {cards.length > 1 && <p className="text-xs font-medium text-stone-500">Page {i + 1}</p>}
            <CardPreview
              manifest={card.manifest}
              backgroundUrl={card.backgroundUrl}
              values={selected?.fieldValues ?? {}}
            />
          </div>
        ))}
      </div>

      <p className="text-xs text-stone-500">
        Live on-screen preview. Generate the print-ready CMYK PDFs from the Generate tab.
      </p>
    </div>
  );
}
