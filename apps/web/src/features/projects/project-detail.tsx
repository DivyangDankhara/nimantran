"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { DashboardShell } from "@/features/dashboard/dashboard-shell";
import { useTRPC } from "@/lib/trpc";
import { ProjectWorkspace } from "./project-workspace";

/** Single project view — header + the tabbed workspace (Design / Guests / Preview / Generate). */
export function ProjectDetail({ projectId }: { projectId: string }) {
  const trpc = useTRPC();
  const project = useQuery(trpc.projects.byId.queryOptions({ id: projectId }));

  return (
    <DashboardShell>
      <Link href="/app" className="text-sm text-maroon-700 hover:underline">
        ← Dashboard
      </Link>

      {project.isPending ? (
        <p className="mt-4 text-stone-500">Loading…</p>
      ) : project.error ? (
        <p className="mt-4 rounded-lg border border-cream-300 bg-cream-100 px-4 py-3 text-sm text-stone-600">
          {project.error.message}
        </p>
      ) : (
        <>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-maroon-900">
            {project.data.name}
          </h1>
          <div className="mt-6">
            <ProjectWorkspace projectId={projectId} />
          </div>
        </>
      )}
    </DashboardShell>
  );
}
