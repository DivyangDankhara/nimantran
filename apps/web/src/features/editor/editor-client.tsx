"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useTRPC } from "@/lib/trpc";
import { TemplateUploader } from "./template-uploader";

// Konva touches the DOM/canvas — load the editor client-side only (no SSR).
const MultiCardEditor = dynamic(
  () => import("./multi-card-editor").then((m) => m.MultiCardEditor),
  { ssr: false, loading: () => <p className="text-stone-500">Loading editor…</p> },
);

/** Editor entry: loads the template's pages; shows the uploader or the page-tabbed canvas editor. */
export function EditorClient({ projectId }: { projectId: string }) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const load = useQuery(trpc.editor.load.queryOptions({ projectId }));
  const [replacing, setReplacing] = useState(false);

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: trpc.editor.load.queryKey({ projectId }) });

  if (load.isPending) return <p className="text-stone-500">Loading editor…</p>;
  if (load.error) return <p className="text-red-600">{load.error.message}</p>;

  const cards = load.data.cards;

  if (cards.length === 0 || replacing) {
    return (
      <TemplateUploader
        projectId={projectId}
        onUploaded={() => {
          setReplacing(false);
          void invalidate();
        }}
        {...(replacing ? { onCancel: () => setReplacing(false) } : {})}
      />
    );
  }

  return (
    <MultiCardEditor projectId={projectId} cards={cards} onReplace={() => setReplacing(true)} />
  );
}
