"use client";

import type { Card } from "@nimantran/manifest";
import * as bg from "../local-store/backgrounds";
import * as store from "../local-store/store";
import { createAppClient } from "./remote";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

/**
 * Generate the guest's local project on the server without saving anything: upload each page
 * background to a temp `ephemeral/{token}/` prefix, then enqueue the render. Returns the batch id
 * to poll. Nothing is persisted — the result ZIP is temporary and swept after a TTL.
 */
export async function startEphemeralGenerate(
  onlyGuestId?: string,
): Promise<{ batchId: string; total: number }> {
  const project = store.getProject();
  if (project.cards.length === 0) throw new Error("Add a template in the Design tab first.");

  const selectedGuests = onlyGuestId
    ? project.guests.filter((g) => g.id === onlyGuestId)
    : project.guests;
  if (selectedGuests.length === 0) {
    throw new Error(onlyGuestId ? "That guest was not found." : "Add at least one guest first.");
  }

  const client = createAppClient(apiUrl);
  const token = crypto.randomUUID();

  const cards: { manifest: Card }[] = [];
  for (let i = 0; i < project.cards.length; i++) {
    const card = project.cards[i]!;
    const blob = await bg.getBlob(card.backgroundKey);
    if (!blob) throw new Error("A page background is missing — re-upload the template.");
    const key = `ephemeral/${token}/bg-${String(i)}`;
    const contentType = blob.type || "image/png";
    const { uploadUrl } = await client.ephemeral.uploadUrl.mutate({ key, contentType });
    const put = await fetch(uploadUrl, {
      method: "PUT",
      body: blob,
      headers: { "content-type": contentType },
    });
    if (!put.ok) throw new Error(`Upload failed (${String(put.status)}).`);
    cards.push({ manifest: { ...card.manifest, backgroundKey: key } });
  }

  const guests = selectedGuests.map((g) => ({ fieldValues: g.fieldValues, language: g.language }));
  const { batchId } = await client.ephemeral.enqueue.mutate({ token, cards, guests });
  return { batchId, total: guests.length };
}

export function fetchEphemeralStatus(batchId: string) {
  return createAppClient(apiUrl).ephemeral.status.query({ batchId });
}
