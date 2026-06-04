"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { EditorClient } from "@/features/editor/editor-client";
import { useTRPC } from "@/lib/trpc";

/** Single project view — the template editor. */
export function ProjectDetail({ projectId }: { projectId: string }) {
  const trpc = useTRPC();
  const project = useQuery(trpc.projects.byId.queryOptions({ id: projectId }));

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-8">
      <Link href="/app" className="text-sm text-maroon-700 hover:underline">
        ← All projects
      </Link>

      {project.isPending ? (
        <p className="text-stone-500">Loading…</p>
      ) : project.error ? (
        <p className="rounded-lg border border-cream-300 bg-cream-100 px-4 py-3 text-sm text-stone-600">
          {project.error.message}
        </p>
      ) : (
        <>
          <h1 className="font-serif text-3xl font-semibold text-maroon-900">{project.data.name}</h1>
          <EditorClient projectId={projectId} />
        </>
      )}
    </main>
  );
}
