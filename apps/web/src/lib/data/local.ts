"use client";

import { cardSchema, type Card } from "@nimantran/manifest";
import * as bg from "../local-store/backgrounds";
import * as store from "../local-store/store";
import type {
  EditorCard,
  GuestSheet,
  GuestUpsertInput,
  ImportRow,
  PageInput,
  ProjectData,
} from "./project-data";

async function toEditorCard(card: store.LocalCard): Promise<EditorCard> {
  return {
    id: card.id,
    name: card.name,
    manifest: card.manifest,
    backgroundUrl: await bg.objectUrl(card.backgroundKey),
  };
}

/** Guest data source — everything in the browser (localStorage + IndexedDB). Nothing hits the server. */
export class LocalProjectData implements ProjectData {
  readonly mode = "local";

  async editorLoad(): Promise<{ cards: EditorCard[] }> {
    return { cards: await Promise.all(store.listCards().map(toEditorCard)) };
  }

  async uploadBackground(_projectId: string, blob: Blob): Promise<{ objectKey: string }> {
    const objectKey = `local-bg-${crypto.randomUUID()}`;
    await bg.putBlob(objectKey, blob);
    return { objectKey };
  }

  async setPages(_projectId: string, pages: PageInput[]): Promise<{ cards: EditorCard[] }> {
    const cards: store.LocalCard[] = pages.map((page, index) => {
      const id = crypto.randomUUID();
      const manifest: Card = cardSchema.parse({
        id,
        name: page.name,
        backgroundKey: page.objectKey,
        size: { width: page.widthMm, height: page.heightMm },
        bleedMm: 3,
        fields: [],
      });
      return { id, name: page.name, position: index, backgroundKey: page.objectKey, manifest };
    });
    store.setCards(cards);
    return { cards: await Promise.all(cards.map(toEditorCard)) };
  }

  async saveManifest(_projectId: string, cardId: string, manifest: Card): Promise<EditorCard> {
    const card = store.saveManifest(cardId, manifest);
    if (!card) throw new Error("Card not found");
    return toEditorCard(card);
  }

  guestsList(): Promise<GuestSheet> {
    return Promise.resolve({ columns: store.getColumns(), guests: store.getGuests() });
  }

  setColumns(_projectId: string, columns: string[]): Promise<{ columns: string[] }> {
    return Promise.resolve({ columns: store.setColumns(columns) });
  }

  upsertGuest(_projectId: string, guest: GuestUpsertInput): Promise<void> {
    store.upsertGuest(guest);
    return Promise.resolve();
  }

  deleteGuest(_projectId: string, guestId: string): Promise<void> {
    store.deleteGuest(guestId);
    return Promise.resolve();
  }

  importGuests(_projectId: string, columns: string[], guests: ImportRow[]): Promise<void> {
    store.importGuests(columns, guests);
    return Promise.resolve();
  }
}
