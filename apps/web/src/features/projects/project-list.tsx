"use client";

import { useQuery } from "@tanstack/react-query";
import { useTRPC } from "@/lib/trpc";

/** Reads projects from the API via tRPC + TanStack Query (docs/engineering/03). */
export function ProjectList() {
  const trpc = useTRPC();
  const { data, isPending, error } = useQuery(trpc.projects.list.queryOptions());

  if (isPending) return <p className="text-gray-500">Loading projects…</p>;
  if (error) return <p className="text-red-600">API error: {error.message}</p>;
  if (data.length === 0) return <p className="text-gray-500">No projects yet.</p>;

  return (
    <ul className="mt-4 list-disc pl-6">
      {data.map((project) => (
        <li key={project.id}>{project.name}</li>
      ))}
    </ul>
  );
}
