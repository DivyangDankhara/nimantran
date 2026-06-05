"use client";

import { useState } from "react";
import type { EditorCard } from "@/lib/data/project-data";
import { CardEditor } from "./card-editor";

/** Page tabs over a template's cards; edits one page at a time (each saves independently). */
export function MultiCardEditor({
  projectId,
  cards,
  onReplace,
}: {
  projectId: string;
  cards: EditorCard[];
  onReplace: () => void;
}) {
  const [index, setIndex] = useState(0);
  const current = cards[Math.min(index, cards.length - 1)];
  if (!current) return null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {cards.length > 1 &&
          cards.map((c, i) => (
            <button
              key={c.id}
              onClick={() => setIndex(i)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                i === index
                  ? "bg-maroon-800 text-cream-50"
                  : "border border-cream-300 text-maroon-800 hover:bg-cream-100"
              }`}
            >
              {c.name || `Page ${String(i + 1)}`}
            </button>
          ))}
        <button onClick={onReplace} className="ml-auto text-sm text-stone-500 hover:underline">
          Replace template
        </button>
      </div>

      <CardEditor key={current.id} projectId={projectId} card={current} />
    </div>
  );
}
