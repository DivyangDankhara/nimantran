"use client";

import * as bg from "../local-store/backgrounds";
import * as store from "../local-store/store";
import { createAppClient } from "./remote";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

/**
 * On sign-in, replay the guest's local working project into their new account, then clear local
 * storage. Returns the new project id (or null if there was nothing local). The whole replay uses
 * the same tRPC procedures the signed-in UI uses, so the result is identical to building it online.
 */
export async function migrateLocalToAccount(): Promise<string | null> {
  if (!store.hasProject()) return null;

  const project = store.getProject();
  const client = createAppClient(apiUrl);

  const created = await client.projects.create.mutate({ name: project.name || "My invitation" });
  const projectId = created.id;

  // Upload each page's background blob, then create the cards in order.
  const pages: { objectKey: string; widthMm: number; heightMm: number; name: string }[] = [];
  for (const card of project.cards) {
    const blob = await bg.getBlob(card.backgroundKey);
    let objectKey = card.backgroundKey;
    if (blob) {
      const contentType = blob.type || "image/png";
      const upload = await client.editor.createUploadUrl.mutate({ projectId, contentType });
      const put = await fetch(upload.uploadUrl, {
        method: "PUT",
        body: blob,
        headers: { "content-type": contentType },
      });
      if (!put.ok) throw new Error(`Upload failed (${String(put.status)}).`);
      objectKey = upload.objectKey;
    }
    pages.push({
      objectKey,
      widthMm: card.manifest.size.width,
      heightMm: card.manifest.size.height,
      name: card.name,
    });
  }

  if (pages.length > 0) {
    const result = await client.editor.setPages.mutate({ projectId, pages });
    // Re-apply each local card's placed fields onto the matching server card (same order).
    for (let i = 0; i < result.cards.length; i++) {
      const serverCard = result.cards[i];
      const localCard = project.cards[i];
      if (!serverCard || !localCard) continue;
      await client.editor.saveManifest.mutate({
        projectId,
        cardId: serverCard.id,
        manifest: { ...serverCard.manifest, fields: localCard.manifest.fields },
      });
    }
  }

  if (project.columns.length > 0 || project.guests.length > 0) {
    await client.guests.setColumns.mutate({ projectId, columns: project.columns });
    if (project.guests.length > 0) {
      await client.guests.import.mutate({
        projectId,
        columns: project.columns,
        guests: project.guests.map((g) => ({ fieldValues: g.fieldValues, language: g.language })),
      });
    }
  }

  // Migrated — wipe the local draft (blobs + JSON).
  for (const card of project.cards) await bg.deleteBlob(card.backgroundKey);
  bg.clearUrlCache();
  store.clear();

  return projectId;
}
