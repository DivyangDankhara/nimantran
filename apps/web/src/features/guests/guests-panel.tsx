"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { GuestDto, GuestLanguage } from "@nimantran/contracts";
import { useTRPC } from "@/lib/trpc";
import { ImportDialog } from "./import-dialog";

const LANGS: { value: GuestLanguage; label: string }[] = [
  { value: "en", label: "English" },
  { value: "hi", label: "हिन्दी" },
  { value: "gu", label: "ગુજરાતી" },
];

/** Guest list: import, manually add/edit, delete — columns come from the template's bound fields. */
export function GuestsPanel({ projectId }: { projectId: string }) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const editor = useQuery(trpc.editor.load.queryOptions({ projectId }));
  const list = useQuery(trpc.guests.list.queryOptions({ projectId }));
  const [importing, setImporting] = useState(false);
  const [editingId, setEditingId] = useState<string | "new" | null>(null);

  const columns = Array.from(new Set(editor.data?.card?.manifest.fields.map((f) => f.key) ?? []));

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: trpc.guests.list.queryKey({ projectId }) });

  const remove = useMutation(
    trpc.guests.delete.mutationOptions({ onSuccess: () => void invalidate() }),
  );

  const editingGuest =
    editingId && editingId !== "new" ? (list.data?.find((g) => g.id === editingId) ?? null) : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={() => {
            setImporting((v) => !v);
            setEditingId(null);
          }}
          className="rounded-lg bg-maroon-800 px-3 py-2 text-sm font-medium text-cream-50 hover:bg-maroon-700"
        >
          Import CSV / Excel
        </button>
        <button
          onClick={() => {
            setEditingId("new");
            setImporting(false);
          }}
          className="rounded-lg border border-cream-300 px-3 py-2 text-sm font-medium text-maroon-800 hover:bg-cream-100"
        >
          + Add guest
        </button>
        {list.data && <span className="text-sm text-stone-500">{list.data.length} guests</span>}
      </div>

      {importing && (
        <ImportDialog
          projectId={projectId}
          fieldKeys={columns}
          onImported={() => {
            setImporting(false);
            void invalidate();
          }}
          onClose={() => setImporting(false)}
        />
      )}

      {editingId !== null && (
        <GuestForm
          projectId={projectId}
          columns={columns}
          guest={editingGuest}
          onDone={() => {
            setEditingId(null);
            void invalidate();
          }}
          onCancel={() => setEditingId(null)}
        />
      )}

      {list.isPending ? (
        <p className="text-stone-500">Loading guests…</p>
      ) : list.error ? (
        <p className="rounded-lg border border-cream-300 bg-cream-100 px-4 py-3 text-sm text-stone-600">
          Start a session to manage guests.
        </p>
      ) : list.data.length === 0 ? (
        <p className="rounded-lg border border-dashed border-cream-300 px-4 py-8 text-center text-stone-500">
          No guests yet — import a list or add one.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-cream-300">
          <table className="w-full text-sm">
            <thead className="bg-cream-100 text-left text-stone-600">
              <tr>
                {columns.map((c) => (
                  <th key={c} className="px-3 py-2 font-medium">
                    {c}
                  </th>
                ))}
                <th className="px-3 py-2 font-medium">Language</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {list.data.map((g) => (
                <tr key={g.id} className="border-t border-cream-200">
                  {columns.map((c) => (
                    <td key={c} className="px-3 py-2 text-stone-800">
                      {g.fieldValues[c] || <span className="text-stone-300">—</span>}
                    </td>
                  ))}
                  <td className="px-3 py-2 text-stone-600">{g.language}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-right">
                    <button
                      onClick={() => {
                        setEditingId(g.id);
                        setImporting(false);
                      }}
                      className="text-maroon-700 hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => {
                        if (window.confirm("Delete this guest?")) {
                          remove.mutate({ projectId, guestId: g.id });
                        }
                      }}
                      className="ml-3 text-red-600 hover:underline"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {columns.length === 0 && (
        <p className="text-sm text-amber-700">
          Add bound fields in the Design tab to give your guest list columns.
        </p>
      )}
    </div>
  );
}

function GuestForm({
  projectId,
  columns,
  guest,
  onDone,
  onCancel,
}: {
  projectId: string;
  columns: string[];
  guest: GuestDto | null;
  onDone: () => void;
  onCancel: () => void;
}) {
  const trpc = useTRPC();
  const [values, setValues] = useState<Record<string, string>>(guest?.fieldValues ?? {});
  const [language, setLanguage] = useState<GuestLanguage>(guest?.language ?? "en");

  const upsert = useMutation(trpc.guests.upsert.mutationOptions({ onSuccess: () => onDone() }));

  return (
    <div className="rounded-xl border border-cream-300 bg-white p-4">
      <p className="mb-3 text-sm font-medium text-maroon-900">
        {guest ? "Edit guest" : "Add guest"}
      </p>
      {columns.length === 0 ? (
        <p className="text-sm text-amber-700">Add bound fields in Design first.</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {columns.map((c) => (
            <label key={c} className="block">
              <span className="mb-1 block text-xs font-medium text-stone-500">{c}</span>
              <input
                value={values[c] ?? ""}
                onChange={(e) => setValues((v) => ({ ...v, [c]: e.target.value }))}
                className="w-full rounded border border-cream-300 px-2 py-1 text-sm"
              />
            </label>
          ))}
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-stone-500">Language</span>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as GuestLanguage)}
              className="w-full rounded border border-cream-300 px-2 py-1 text-sm"
            >
              {LANGS.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
      {upsert.error && <p className="mt-2 text-sm text-red-600">{upsert.error.message}</p>}
      <div className="mt-3 flex gap-2">
        <button
          onClick={() =>
            upsert.mutate({
              projectId,
              guest: { ...(guest ? { id: guest.id } : {}), fieldValues: values, language },
            })
          }
          disabled={upsert.isPending}
          className="rounded-lg bg-gold-400 px-4 py-2 text-sm font-semibold text-maroon-950 hover:bg-gold-300 disabled:opacity-50"
        >
          {guest ? "Save" : "Add"}
        </button>
        <button onClick={onCancel} className="text-sm text-stone-500 hover:underline">
          Cancel
        </button>
      </div>
    </div>
  );
}
