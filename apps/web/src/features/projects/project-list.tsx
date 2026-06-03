"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTRPC } from "@/lib/trpc";

/** Lists projects and creates one (create requires a session — guestProcedure). docs/engineering/03. */
export function ProjectList() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const list = useQuery(trpc.projects.list.queryOptions());
  const create = useMutation(
    trpc.projects.create.mutationOptions({
      onSuccess: () => queryClient.invalidateQueries({ queryKey: trpc.projects.list.queryKey() }),
    }),
  );

  return (
    <div className="mt-4">
      <button
        className="rounded bg-indigo-600 px-3 py-1 text-white disabled:opacity-50"
        disabled={create.isPending}
        onClick={() => create.mutate({ name: `Project ${new Date().toLocaleTimeString()}` })}
      >
        New project
      </button>
      {create.error && <p className="mt-2 text-red-600">Create failed: {create.error.message}</p>}

      {list.isPending ? (
        <p className="mt-3 text-gray-500">Loading projects…</p>
      ) : list.error ? (
        <p className="mt-3 text-red-600">API error: {list.error.message}</p>
      ) : list.data.length === 0 ? (
        <p className="mt-3 text-gray-500">No projects yet.</p>
      ) : (
        <ul className="mt-3 list-disc pl-6">
          {list.data.map((project) => (
            <li key={project.id}>{project.name}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
