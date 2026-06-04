"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import type { ProjectDto } from "@nimantran/contracts";
import { useTRPC } from "@/lib/trpc";

/** Project dashboard: create, list, open, rename, delete — all scoped to the session (docs/engineering/03). */
export function ProjectDashboard() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const list = useQuery(trpc.projects.list.queryOptions());
  const [name, setName] = useState("");

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: trpc.projects.list.queryKey() });

  const create = useMutation(
    trpc.projects.create.mutationOptions({
      onSuccess: () => {
        setName("");
        void invalidate();
      },
    }),
  );

  return (
    <div className="space-y-5">
      <form
        className="flex flex-col gap-2 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          const trimmed = name.trim();
          if (trimmed) create.mutate({ name: trimmed });
        }}
      >
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New project — e.g. Riya &amp; Arjun's Wedding"
          className="w-full rounded-lg border border-cream-300 bg-white px-3 py-2 text-stone-800 outline-none focus:border-gold-400 focus:ring-2 focus:ring-gold-400/30"
        />
        <button
          type="submit"
          disabled={create.isPending}
          className="shrink-0 rounded-lg bg-maroon-800 px-4 py-2 font-medium text-cream-50 transition hover:bg-maroon-700 disabled:opacity-50"
        >
          Create project
        </button>
      </form>
      {create.error && (
        <p className="text-sm text-red-600">Create failed: {create.error.message}</p>
      )}

      {list.isPending ? (
        <p className="text-stone-500">Loading projects…</p>
      ) : list.error ? (
        <p className="rounded-lg border border-cream-300 bg-cream-100 px-4 py-3 text-sm text-stone-600">
          Start a session above (continue as guest or sign in) to see your projects.
        </p>
      ) : list.data.length === 0 ? (
        <p className="rounded-lg border border-dashed border-cream-300 px-4 py-8 text-center text-stone-500">
          No projects yet — create your first one above.
        </p>
      ) : (
        <ul className="space-y-3">
          {list.data.map((project) => (
            <ProjectRow key={project.id} project={project} onChanged={invalidate} />
          ))}
        </ul>
      )}
    </div>
  );
}

function ProjectRow({
  project,
  onChanged,
}: {
  project: ProjectDto;
  onChanged: () => Promise<unknown>;
}) {
  const trpc = useTRPC();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(project.name);

  const rename = useMutation(
    trpc.projects.rename.mutationOptions({
      onSuccess: () => {
        setEditing(false);
        void onChanged();
      },
    }),
  );
  const remove = useMutation(
    trpc.projects.delete.mutationOptions({ onSuccess: () => void onChanged() }),
  );

  if (editing) {
    return (
      <li className="rounded-xl border border-cream-300 bg-white p-4 shadow-sm">
        <form
          className="flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            const trimmed = draft.trim();
            if (trimmed) rename.mutate({ id: project.id, name: trimmed });
          }}
        >
          <input
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className="w-full rounded-lg border border-cream-300 px-3 py-2 outline-none focus:border-gold-400 focus:ring-2 focus:ring-gold-400/30"
          />
          <div className="flex shrink-0 gap-2">
            <button
              type="submit"
              disabled={rename.isPending}
              className="rounded-lg bg-maroon-800 px-3 py-2 text-sm font-medium text-cream-50 disabled:opacity-50"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                setDraft(project.name);
              }}
              className="rounded-lg border border-cream-300 px-3 py-2 text-sm text-stone-600"
            >
              Cancel
            </button>
          </div>
        </form>
        {rename.error && <p className="mt-2 text-sm text-red-600">{rename.error.message}</p>}
      </li>
    );
  }

  return (
    <li className="flex items-center justify-between gap-3 rounded-xl border border-cream-300 bg-white p-4 shadow-sm transition hover:shadow-md">
      <div className="min-w-0">
        <Link
          href={`/app/projects/${project.id}`}
          className="font-medium text-maroon-900 hover:underline"
        >
          {project.name}
        </Link>
        <p className="text-xs text-stone-500">
          Created {new Date(project.createdAt).toLocaleDateString()}
          {!project.isPersistent && " · guest (ephemeral)"}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-3 text-sm">
        <button onClick={() => setEditing(true)} className="text-maroon-700 hover:underline">
          Rename
        </button>
        <button
          onClick={() => {
            if (window.confirm(`Delete “${project.name}”? This cannot be undone.`)) {
              remove.mutate({ id: project.id });
            }
          }}
          disabled={remove.isPending}
          className="text-red-600 hover:underline disabled:opacity-50"
        >
          Delete
        </button>
      </div>
    </li>
  );
}
