"use client";

import { useState } from "react";
import { EditorClient } from "@/features/editor/editor-client";
import { GeneratePanel } from "@/features/generate/generate-panel";
import { GuestsPanel } from "@/features/guests/guests-panel";
import { PreviewPanel } from "@/features/preview/preview-panel";

const TABS = ["Design", "Guests", "Preview", "Generate"] as const;
type Tab = (typeof TABS)[number];

/** Tabbed project workspace: design the card, manage guests, preview a guest. */
export function ProjectWorkspace({ projectId }: { projectId: string }) {
  const [tab, setTab] = useState<Tab>("Design");

  return (
    <div>
      <div className="flex gap-2 border-b border-cream-300">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium transition ${
              tab === t
                ? "border-maroon-700 text-maroon-900"
                : "border-transparent text-stone-500 hover:text-maroon-700"
            }`}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="pt-6">
        {tab === "Design" && <EditorClient projectId={projectId} />}
        {tab === "Guests" && <GuestsPanel projectId={projectId} />}
        {tab === "Preview" && <PreviewPanel projectId={projectId} />}
        {tab === "Generate" && <GeneratePanel projectId={projectId} />}
      </div>
    </div>
  );
}
