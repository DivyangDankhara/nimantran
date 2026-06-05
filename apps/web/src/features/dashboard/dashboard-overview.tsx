"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { Modal } from "@/components/modal";
import { ProjectCard } from "@/features/projects/project-card";
import { useTRPC } from "@/lib/trpc";

/** Signed-in dashboard: headline stats + a visual grid of projects with a create flow. */
export function DashboardOverview() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const overview = useQuery(trpc.projects.overview.queryOptions());
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: trpc.projects.overview.queryKey() });

  const create = useMutation(
    trpc.projects.create.mutationOptions({
      onSuccess: () => {
        setCreating(false);
        setName("");
        void invalidate();
      },
    }),
  );

  const projects = overview.data ?? [];
  const totalGuests = projects.reduce((sum, p) => sum + p.guestCount, 0);
  const totalGenerated = projects.reduce(
    (sum, p) => sum + (p.lastBatch?.status === "completed" ? p.lastBatch.totalCount : 0),
    0,
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-maroon-900">Your invitations</h1>
        <p className="mt-1 text-stone-600">
          Create a project, design your card, and generate a personalized PDF for every guest.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Projects" value={projects.length} icon={<FolderIcon />} />
        <StatCard label="Guests" value={totalGuests} icon={<UsersIcon />} />
        <StatCard label="Invitations generated" value={totalGenerated} icon={<SparkleIcon />} />
      </div>

      <div>
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl font-semibold text-maroon-900">Projects</h2>
          <button
            onClick={() => setCreating(true)}
            className="rounded-lg bg-maroon-800 px-4 py-2 text-sm font-medium text-cream-50 transition hover:bg-maroon-700"
          >
            + New project
          </button>
        </div>

        {overview.isPending ? (
          <p className="mt-5 text-stone-500">Loading projects…</p>
        ) : overview.error ? (
          <p className="mt-5 rounded-lg border border-cream-300 bg-cream-100 px-4 py-3 text-sm text-stone-600">
            {overview.error.message}
          </p>
        ) : projects.length === 0 ? (
          <button
            onClick={() => setCreating(true)}
            className="mt-5 block w-full rounded-2xl border border-dashed border-cream-300 bg-white px-6 py-16 text-center transition hover:border-gold-400 hover:bg-cream-50"
          >
            <span className="font-serif text-xl font-semibold text-maroon-900">
              Create your first project
            </span>
            <span className="mt-1 block text-sm text-stone-500">
              Upload a design, import your guests, and generate.
            </span>
          </button>
        ) : (
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((p) => (
              <ProjectCard key={p.id} project={p} onChanged={invalidate} />
            ))}
            <button
              onClick={() => setCreating(true)}
              className="flex min-h-[12rem] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-cream-300 text-stone-500 transition hover:border-gold-400 hover:bg-cream-50 hover:text-maroon-700"
            >
              <span className="text-3xl">+</span>
              <span className="text-sm font-medium">New project</span>
            </button>
          </div>
        )}
      </div>

      <Modal open={creating} onClose={() => setCreating(false)} title="New project">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const trimmed = name.trim();
            if (trimmed) create.mutate({ name: trimmed });
          }}
        >
          <label className="mb-1 block text-xs font-medium text-stone-500">Project name</label>
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Riya &amp; Arjun's Wedding"
            className="w-full rounded-lg border border-cream-300 px-3 py-2 text-sm outline-none focus:border-gold-400 focus:ring-2 focus:ring-gold-400/30"
          />
          {create.error && <p className="mt-2 text-sm text-red-600">{create.error.message}</p>}
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="rounded-lg border border-cream-300 px-4 py-2 text-sm text-stone-600 hover:bg-cream-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={create.isPending}
              className="rounded-lg bg-maroon-800 px-4 py-2 text-sm font-semibold text-cream-50 hover:bg-maroon-700 disabled:opacity-50"
            >
              {create.isPending ? "Creating…" : "Create project"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function StatCard({ label, value, icon }: { label: string; value: number; icon: ReactNode }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-cream-300 bg-white p-5 shadow-sm">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-maroon-50 text-maroon-700">
        {icon}
      </div>
      <div>
        <p className="font-serif text-2xl font-semibold text-maroon-900">{value}</p>
        <p className="text-sm text-stone-500">{label}</p>
      </div>
    </div>
  );
}

function iconProps() {
  return {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className: "h-5 w-5",
    "aria-hidden": true,
  };
}

function FolderIcon() {
  return (
    <svg {...iconProps()}>
      <path d="M4 5h5l2 2h9a1 1 0 0 1 1 1v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" />
    </svg>
  );
}

function UsersIcon() {
  return (
    <svg {...iconProps()}>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

function SparkleIcon() {
  return (
    <svg {...iconProps()}>
      <path d="M12 3v4M12 17v4M3 12h4M17 12h4" />
      <path d="M12 8c.7 2.3 1.7 3.3 4 4-2.3.7-3.3 1.7-4 4-.7-2.3-1.7-3.3-4-4 2.3-.7 3.3-1.7 4-4Z" />
    </svg>
  );
}
