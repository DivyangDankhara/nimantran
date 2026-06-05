"use client";

import { createTRPCClient, httpBatchLink } from "@trpc/client";
import type { AppRouter } from "@nimantran/api/trpc";
import type { Card } from "@nimantran/manifest";
import type {
  EditorCard,
  GuestSheet,
  GuestUpsertInput,
  ImportRow,
  PageInput,
  ProjectData,
} from "./project-data";

/** Vanilla tRPC client (sends the Better Auth cookie cross-origin, like src/lib/trpc.tsx). */
export function createAppClient(apiUrl: string) {
  return createTRPCClient<AppRouter>({
    links: [
      httpBatchLink({
        url: `${apiUrl}/trpc`,
        fetch: (url, options) => fetch(url, { ...options, credentials: "include" } as RequestInit),
      }),
    ],
  });
}

export type AppTRPCClient = ReturnType<typeof createAppClient>;

/** Signed-in data source — the existing tRPC procedures (Postgres + MinIO). */
export class RemoteProjectData implements ProjectData {
  readonly mode = "remote";

  constructor(private readonly client: AppTRPCClient) {}

  editorLoad(projectId: string): Promise<{ cards: EditorCard[] }> {
    return this.client.editor.load.query({ projectId });
  }

  async uploadBackground(
    projectId: string,
    blob: Blob,
    contentType: string,
  ): Promise<{ objectKey: string }> {
    const { uploadUrl, objectKey } = await this.client.editor.createUploadUrl.mutate({
      projectId,
      contentType,
    });
    const put = await fetch(uploadUrl, {
      method: "PUT",
      body: blob,
      headers: { "content-type": contentType },
    });
    if (!put.ok) throw new Error(`Upload failed (${String(put.status)}).`);
    return { objectKey };
  }

  setPages(projectId: string, pages: PageInput[]): Promise<{ cards: EditorCard[] }> {
    return this.client.editor.setPages.mutate({ projectId, pages });
  }

  saveManifest(projectId: string, cardId: string, manifest: Card): Promise<EditorCard> {
    return this.client.editor.saveManifest.mutate({ projectId, cardId, manifest });
  }

  guestsList(projectId: string): Promise<GuestSheet> {
    return this.client.guests.list.query({ projectId });
  }

  setColumns(projectId: string, columns: string[]): Promise<{ columns: string[] }> {
    return this.client.guests.setColumns.mutate({ projectId, columns });
  }

  async upsertGuest(projectId: string, guest: GuestUpsertInput): Promise<void> {
    await this.client.guests.upsert.mutate({ projectId, guest });
  }

  async deleteGuest(projectId: string, guestId: string): Promise<void> {
    await this.client.guests.delete.mutate({ projectId, guestId });
  }

  async importGuests(projectId: string, columns: string[], guests: ImportRow[]): Promise<void> {
    await this.client.guests.import.mutate({ projectId, columns, guests });
  }
}
