"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import dynamic from "next/dynamic";
import { useTRPC } from "@/lib/trpc";
import { BackgroundUploader } from "./background-uploader";

// Konva touches the DOM/canvas — load the editor client-side only (no SSR).
const CardEditor = dynamic(() => import("./card-editor").then((m) => m.CardEditor), {
  ssr: false,
  loading: () => <p className="text-stone-500">Loading editor…</p>,
});

/** Editor entry: loads the project's card; shows the uploader or the canvas editor. */
export function EditorClient({ projectId }: { projectId: string }) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const load = useQuery(trpc.editor.load.queryOptions({ projectId }));

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: trpc.editor.load.queryKey({ projectId }) });

  if (load.isPending) return <p className="text-stone-500">Loading editor…</p>;
  if (load.error) return <p className="text-red-600">{load.error.message}</p>;

  return load.data.card ? (
    <CardEditor projectId={projectId} card={load.data.card} />
  ) : (
    <BackgroundUploader projectId={projectId} onUploaded={() => void invalidate()} />
  );
}
