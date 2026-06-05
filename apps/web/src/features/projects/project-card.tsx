"use client";

import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import type { ProjectOverviewDto } from "@nimantran/contracts";
import { Modal } from "@/components/modal";
import { useTRPC } from "@/lib/trpc";

type Status = NonNullable<ProjectOverviewDto["lastBatch"]>["status"];

const STATUS_BADGE: Record<Status, { label: string; cls: string }> = {
  completed: { label: "Ready", cls: "bg-green-100 text-green-700" },
  running: { label: "Rendering", cls: "bg-amber-100 text-amber-700" },
  pending: { label: "Queued", cls: "bg-amber-100 text-amber-700" },
  failed: { label: "Failed", cls: "bg-red-100 text-red-700" },
};

const plural = (n: number, w: string) => `${String(n)} ${w}${n === 1 ? "" : "s"}`;

export function ProjectCard({
  project,
  onChanged,
}: {
  project: ProjectOverviewDto;
  onChanged: () => void;
}) {
  const trpc = useTRPC();
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(project.name);

  const rename = useMutation(
    trpc.projects.rename.mutationOptions({
      onSuccess: () => {
        setRenaming(false);
        onChanged();
      },
    }),
  );
  const remove = useMutation(
    trpc.projects.delete.mutationOptions({ onSuccess: () => onChanged() }),
  );

  const href = `/app/projects/${project.id}`;
  const badge = project.lastBatch ? STATUS_BADGE[project.lastBatch.status] : null;

  return (
    <div className="group overflow-hidden rounded-2xl border border-cream-300 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <Link href={href} className="block">
        <div className="relative aspect-[4/3] overflow-hidden bg-gradient-to-br from-maroon-800 to-maroon-950">
          {project.thumbnailUrl ? (
            <img
              src={project.thumbnailUrl}
              alt=""
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center font-serif text-5xl text-gold-300/50">
              {project.name.slice(0, 1).toUpperCase()}
            </div>
          )}
          {badge && (
            <span
              className={`absolute right-2 top-2 rounded-full px-2.5 py-0.5 text-xs font-medium ${badge.cls}`}
            >
              {badge.label}
            </span>
          )}
        </div>
      </Link>

      <div className="p-4">
        <Link href={href} className="line-clamp-1 font-medium text-maroon-900 hover:underline">
          {project.name}
        </Link>
        <p className="mt-1 text-xs text-stone-500">
          {plural(project.pageCount, "page")} · {plural(project.guestCount, "guest")}
        </p>

        <div className="mt-3 flex items-center gap-3 text-sm">
          <Link
            href={href}
            className="rounded-lg bg-maroon-800 px-3 py-1.5 font-medium text-cream-50 transition hover:bg-maroon-700"
          >
            Open
          </Link>
          <button
            onClick={() => {
              setName(project.name);
              setRenaming(true);
            }}
            className="text-stone-500 transition hover:text-maroon-700"
          >
            Rename
          </button>
          <button
            onClick={() => {
              if (window.confirm(`Delete "${project.name}"? This cannot be undone.`)) {
                remove.mutate({ id: project.id });
              }
            }}
            disabled={remove.isPending}
            className="ml-auto text-stone-400 transition hover:text-red-600 disabled:opacity-50"
          >
            Delete
          </button>
        </div>
      </div>

      <Modal open={renaming} onClose={() => setRenaming(false)} title="Rename project">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const trimmed = name.trim();
            if (trimmed) rename.mutate({ id: project.id, name: trimmed });
          }}
        >
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg border border-cream-300 px-3 py-2 text-sm outline-none focus:border-gold-400 focus:ring-2 focus:ring-gold-400/30"
          />
          {rename.error && <p className="mt-2 text-sm text-red-600">{rename.error.message}</p>}
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRenaming(false)}
              className="rounded-lg border border-cream-300 px-4 py-2 text-sm text-stone-600 hover:bg-cream-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={rename.isPending}
              className="rounded-lg bg-maroon-800 px-4 py-2 text-sm font-semibold text-cream-50 hover:bg-maroon-700 disabled:opacity-50"
            >
              Save
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
