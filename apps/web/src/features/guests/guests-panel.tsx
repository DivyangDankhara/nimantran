"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import type { GuestDto } from "@nimantran/contracts";
import { useTRPC } from "@/lib/trpc";
import { parseGuestFile } from "./parse";

/**
 * Standalone guest spreadsheet — independent of the card's bound fields. Import a CSV/XLSX as-is
 * (headers become columns, no mapping), add columns/rows, edit cells inline, and select a guest.
 */
export function GuestsPanel({ projectId }: { projectId: string }) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const list = useQuery(trpc.guests.list.queryOptions({ projectId }));
  const fileRef = useRef<HTMLInputElement>(null);
  // Accumulates the latest cell values per guest so rapid edits merge (avoids lost updates).
  const draftRef = useRef<Map<string, Record<string, string>>>(new Map());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: trpc.guests.list.queryKey({ projectId }) });
  const onSuccess = () => void invalidate();

  const setColumns = useMutation(trpc.guests.setColumns.mutationOptions({ onSuccess }));
  const upsert = useMutation(trpc.guests.upsert.mutationOptions({ onSuccess }));
  const remove = useMutation(trpc.guests.delete.mutationOptions({ onSuccess }));
  const importGuests = useMutation(trpc.guests.import.mutationOptions({ onSuccess }));

  const columns = list.data?.columns ?? [];
  const guests = list.data?.guests ?? [];
  const selected = guests.find((g) => g.id === selectedId) ?? null;
  const busy =
    upsert.isPending || importGuests.isPending || setColumns.isPending || remove.isPending;

  function addColumn() {
    const name = window.prompt("New column name")?.trim();
    if (!name) return;
    if (columns.includes(name)) {
      setError(`Column "${name}" already exists.`);
      return;
    }
    setError(null);
    setColumns.mutate({ projectId, columns: [...columns, name] });
  }

  function removeColumn(col: string) {
    if (!window.confirm(`Remove the "${col}" column? (its values stay stored but hidden)`)) return;
    setColumns.mutate({ projectId, columns: columns.filter((c) => c !== col) });
  }

  function addRow() {
    upsert.mutate({ projectId, guest: { fieldValues: {}, language: "en" } });
  }

  function commitCell(guest: GuestDto, col: string, value: string) {
    const base = draftRef.current.get(guest.id) ?? guest.fieldValues;
    if ((base[col] ?? "") === value) return;
    const next = { ...base, [col]: value };
    draftRef.current.set(guest.id, next);
    upsert.mutate({
      projectId,
      guest: { id: guest.id, fieldValues: next, language: guest.language },
    });
  }

  function onPickFile(file: File) {
    setError(null);
    void parseGuestFile(file)
      .then((parsed) => {
        const rows = parsed.rows
          .map((r) => ({ fieldValues: r, language: "en" as const }))
          .filter((g) => Object.values(g.fieldValues).some((v) => v.trim() !== ""));
        if (parsed.headers.length === 0 && rows.length === 0) {
          setError("No data found in that file.");
          return;
        }
        importGuests.mutate({ projectId, columns: parsed.headers, guests: rows });
      })
      .catch((e: unknown) =>
        setError(e instanceof Error ? e.message : "Could not read that file."),
      );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={() => fileRef.current?.click()}
          className="rounded-lg bg-maroon-800 px-3 py-2 text-sm font-medium text-cream-50 hover:bg-maroon-700"
        >
          Import CSV / Excel
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".csv,.xlsx,.xls"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onPickFile(f);
            e.target.value = "";
          }}
        />
        <button
          onClick={addColumn}
          className="rounded-lg border border-cream-300 px-3 py-2 text-sm font-medium text-maroon-800 hover:bg-cream-100"
        >
          + Column
        </button>
        <button
          onClick={addRow}
          className="rounded-lg border border-cream-300 px-3 py-2 text-sm font-medium text-maroon-800 hover:bg-cream-100"
        >
          + Row
        </button>
        <span className="text-sm text-stone-500">
          {guests.length} guests · {columns.length} columns
        </span>
        {busy && <span className="text-xs text-stone-400">saving…</span>}
      </div>

      {error && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {list.isPending ? (
        <p className="text-stone-500">Loading guests…</p>
      ) : list.error ? (
        <p className="rounded-lg border border-cream-300 bg-cream-100 px-4 py-3 text-sm text-stone-600">
          Start a session to manage guests.
        </p>
      ) : columns.length === 0 && guests.length === 0 ? (
        <p className="rounded-lg border border-dashed border-cream-300 px-4 py-8 text-center text-stone-500">
          Import a CSV / Excel file, or add a column to start your guest list.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-cream-300">
          <table className="w-full text-sm">
            <thead className="bg-cream-100 text-left text-stone-600">
              <tr>
                <th className="w-10 px-3 py-2" />
                {columns.map((col) => (
                  <th key={col} className="px-3 py-2 font-medium">
                    <span className="inline-flex items-center gap-1">
                      {col}
                      <button
                        onClick={() => removeColumn(col)}
                        title={`Remove "${col}"`}
                        className="leading-none text-stone-300 hover:text-red-500"
                      >
                        ×
                      </button>
                    </span>
                  </th>
                ))}
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {guests.map((g) => (
                <tr
                  key={g.id}
                  className={`border-t border-cream-200 ${selectedId === g.id ? "bg-cream-200" : ""}`}
                >
                  <td className="px-3 py-2 text-center">
                    <input
                      type="radio"
                      name="guest-select"
                      checked={selectedId === g.id}
                      onChange={() => setSelectedId(g.id)}
                      aria-label="Select guest"
                    />
                  </td>
                  {columns.map((col) => (
                    <td key={col} className="px-1 py-1">
                      <input
                        defaultValue={g.fieldValues[col] ?? ""}
                        onBlur={(e) => commitCell(g, col, e.target.value)}
                        className="w-full min-w-[8rem] rounded border border-transparent bg-transparent px-2 py-1 text-stone-800 hover:border-cream-300 focus:border-gold-400 focus:bg-white focus:outline-none"
                      />
                    </td>
                  ))}
                  <td className="whitespace-nowrap px-3 py-2 text-right">
                    <button
                      onClick={() => {
                        if (window.confirm("Delete this guest?")) {
                          if (selectedId === g.id) setSelectedId(null);
                          remove.mutate({ projectId, guestId: g.id });
                        }
                      }}
                      className="text-red-600 hover:underline"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
              {guests.length === 0 && (
                <tr>
                  <td colSpan={columns.length + 2} className="px-3 py-6 text-center text-stone-400">
                    No rows yet — add a row or import a file.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <p className="text-sm text-stone-600">
          Selected:{" "}
          <span className="font-medium text-maroon-900">{guestLabel(selected, columns)}</span>
          <button
            onClick={() => setSelectedId(null)}
            className="ml-2 text-xs text-stone-400 hover:underline"
          >
            clear
          </button>
        </p>
      )}
    </div>
  );
}

function guestLabel(g: GuestDto, columns: string[]): string {
  for (const c of columns) {
    const v = g.fieldValues[c]?.trim();
    if (v) return v;
  }
  return `Guest ${g.id.slice(0, 6)}`;
}
