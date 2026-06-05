"use client";

import { createContext, useContext } from "react";
import type { GuestDto, GuestLanguage } from "@nimantran/contracts";
import type { Card } from "@nimantran/manifest";

/** A card (template page) as the editor/preview consume it. */
export interface EditorCard {
  id: string;
  name: string;
  manifest: Card;
  backgroundUrl: string | null;
}

export interface GuestSheet {
  columns: string[];
  guests: GuestDto[];
}

export interface GuestUpsertInput {
  id?: string;
  fieldValues: Record<string, string>;
  language: GuestLanguage;
}

export interface ImportRow {
  fieldValues: Record<string, string>;
  language: GuestLanguage;
}

export interface PageInput {
  objectKey: string;
  widthMm: number;
  heightMm: number;
  name: string;
}

/**
 * The one seam between guest (local) and signed-in (server) data. Components consume this instead of
 * tRPC directly, so the same UI works in both modes (docs/engineering/03). `projectId` is a sentinel
 * (`"local"`) in guest mode.
 */
export interface ProjectData {
  readonly mode: "local" | "remote";

  editorLoad(projectId: string): Promise<{ cards: EditorCard[] }>;
  uploadBackground(
    projectId: string,
    blob: Blob,
    contentType: string,
  ): Promise<{ objectKey: string }>;
  setPages(projectId: string, pages: PageInput[]): Promise<{ cards: EditorCard[] }>;
  saveManifest(projectId: string, cardId: string, manifest: Card): Promise<EditorCard>;

  guestsList(projectId: string): Promise<GuestSheet>;
  setColumns(projectId: string, columns: string[]): Promise<{ columns: string[] }>;
  upsertGuest(projectId: string, guest: GuestUpsertInput): Promise<void>;
  deleteGuest(projectId: string, guestId: string): Promise<void>;
  importGuests(projectId: string, columns: string[], guests: ImportRow[]): Promise<void>;
}

export const ProjectDataContext = createContext<ProjectData | null>(null);

export function useProjectData(): ProjectData {
  const ctx = useContext(ProjectDataContext);
  if (!ctx) throw new Error("useProjectData must be used within a ProjectDataProvider");
  return ctx;
}

/** Shared query keys so local and remote share the cache and invalidation works in both modes. */
export const dataKeys = {
  editorLoad: (projectId: string) => ["pd", "editor", "load", projectId] as const,
  guestsList: (projectId: string) => ["pd", "guests", "list", projectId] as const,
};
