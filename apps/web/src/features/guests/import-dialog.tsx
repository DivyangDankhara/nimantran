"use client";

import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import type { GuestLanguage } from "@nimantran/contracts";
import { useTRPC } from "@/lib/trpc";
import { parseGuestFile, type ParsedSheet } from "./parse";

const LANGUAGE_TARGET = "__language";
const IGNORE_TARGET = "__ignore";

function normalizeLanguage(raw: string): GuestLanguage {
  const v = raw.trim().toLowerCase();
  if (v.startsWith("gu")) return "gu";
  if (v.startsWith("hi") || v.includes("हिन")) return "hi";
  return "en";
}

/** File → parse → map columns to bound fields/language → bulk import. */
export function ImportDialog({
  projectId,
  fieldKeys,
  onImported,
  onClose,
}: {
  projectId: string;
  fieldKeys: string[];
  onImported: () => void;
  onClose: () => void;
}) {
  const trpc = useTRPC();
  const [sheet, setSheet] = useState<ParsedSheet | null>(null);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  const importGuests = useMutation(
    trpc.guests.import.mutationOptions({ onSuccess: () => onImported() }),
  );

  async function onFile(file: File) {
    setError(null);
    try {
      const parsed = await parseGuestFile(file);
      if (parsed.headers.length === 0) {
        setError("No columns found in that file.");
        return;
      }
      const auto: Record<string, string> = {};
      for (const h of parsed.headers) {
        const lower = h.trim().toLowerCase();
        const matchKey = fieldKeys.find(
          (k) => k.toLowerCase() === lower || k.toLowerCase().replace(/_/g, " ") === lower,
        );
        if (matchKey) auto[h] = matchKey;
        else if (lower === "language" || lower === "lang") auto[h] = LANGUAGE_TARGET;
        else auto[h] = IGNORE_TARGET;
      }
      setMapping(auto);
      setSheet(parsed);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not read that file.");
    }
  }

  const guests = sheet
    ? sheet.rows
        .map((row) => {
          const fieldValues: Record<string, string> = {};
          let language: GuestLanguage = "en";
          for (const [header, target] of Object.entries(mapping)) {
            const value = (row[header] ?? "").trim();
            if (target === IGNORE_TARGET || value === "") continue;
            if (target === LANGUAGE_TARGET) language = normalizeLanguage(value);
            else fieldValues[target] = value;
          }
          return { fieldValues, language };
        })
        .filter((g) => Object.keys(g.fieldValues).length > 0)
    : [];

  return (
    <div className="rounded-2xl border border-cream-300 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <h3 className="font-serif text-lg font-semibold text-maroon-900">Import guests</h3>
        <button onClick={onClose} className="text-sm text-stone-500 hover:underline">
          Close
        </button>
      </div>

      {!sheet ? (
        <div className="mt-4">
          <label className="inline-block cursor-pointer rounded-lg bg-maroon-800 px-4 py-2 text-sm font-medium text-cream-50 hover:bg-maroon-700">
            Choose CSV or Excel file
            <input
              type="file"
              accept=".csv,.xlsx,.xls"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void onFile(f);
              }}
            />
          </label>
          <p className="mt-2 text-xs text-stone-500">
            First row should be column headers (Name, Family, Language…).
          </p>
          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          <p className="text-sm text-stone-600">
            Map each column. {sheet.rows.length} rows detected.
          </p>
          <div className="space-y-2">
            {sheet.headers.map((h) => (
              <div key={h} className="flex items-center gap-3">
                <span className="w-40 shrink-0 truncate text-sm font-medium text-stone-700">
                  {h}
                </span>
                <span className="text-stone-400">→</span>
                <select
                  value={mapping[h] ?? IGNORE_TARGET}
                  onChange={(e) => setMapping((m) => ({ ...m, [h]: e.target.value }))}
                  className="flex-1 rounded border border-cream-300 px-2 py-1 text-sm"
                >
                  <option value={IGNORE_TARGET}>Ignore</option>
                  <option value={LANGUAGE_TARGET}>Language (gu / hi / en)</option>
                  {fieldKeys.map((k) => (
                    <option key={k} value={k}>{`{{${k}}}`}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>
          {fieldKeys.length === 0 && (
            <p className="text-sm text-amber-700">
              Tip: add bound fields in the Design tab to map columns to them.
            </p>
          )}
          {importGuests.error && (
            <p className="text-sm text-red-600">{importGuests.error.message}</p>
          )}
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                if (guests.length > 0) importGuests.mutate({ projectId, guests });
              }}
              disabled={importGuests.isPending || guests.length === 0}
              className="rounded-lg bg-gold-400 px-4 py-2 text-sm font-semibold text-maroon-950 hover:bg-gold-300 disabled:opacity-50"
            >
              {importGuests.isPending ? "Importing…" : `Import ${guests.length} guests`}
            </button>
            <button
              onClick={() => {
                setSheet(null);
                setMapping({});
              }}
              className="text-sm text-stone-500 hover:underline"
            >
              Choose a different file
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
