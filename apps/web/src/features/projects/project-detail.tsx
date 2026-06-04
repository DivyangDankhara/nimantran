"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useTRPC } from "@/lib/trpc";

/** Single project view. The Konva template editor lands here in the next slices. */
export function ProjectDetail({ projectId }: { projectId: string }) {
  const trpc = useTRPC();
  const project = useQuery(trpc.projects.byId.queryOptions({ id: projectId }));

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-8">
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
          <div className="rounded-2xl border border-cream-300 bg-white p-8 text-stone-600 shadow-sm">
            <p className="font-medium text-maroon-900">Template editor</p>
            <p className="mt-1 text-sm">
              Coming next — upload an invitation background and place bound fields like{" "}
              <code className="rounded bg-cream-100 px-1">{"{{guest_name}}"}</code>. (Phase 1,
              slices 2–3.)
            </p>
          </div>
        </>
      )}
    </main>
  );
}
