"use client";

import type { GuestDto, GuestLanguage } from "@nimantran/contracts";
import { cardSchema, type Card } from "@nimantran/manifest";

/**
 * The guest's single local working project, in localStorage (JSON) + IndexedDB (background blobs,
 * see ./backgrounds). Nothing here ever reaches the server until the guest signs in and migrates.
 */
const KEY = "nimantran.localProject.v1";

export interface LocalCard {
  id: string;
  name: string;
  position: number;
  backgroundKey: string;
  manifest: Card;
}

export interface LocalProject {
  name: string;
  columns: string[];
  guests: GuestDto[];
  cards: LocalCard[];
}

const empty = (): LocalProject => ({ name: "My invitation", columns: [], guests: [], cards: [] });

function read(): LocalProject {
  if (typeof localStorage === "undefined") return empty();
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as LocalProject) : empty();
  } catch {
    return empty();
  }
}

function write(project: LocalProject): void {
  if (typeof localStorage !== "undefined") localStorage.setItem(KEY, JSON.stringify(project));
}

const uuid = (): string => crypto.randomUUID();

function cleanColumns(columns: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const c of columns) {
    const t = c.trim();
    if (t && !seen.has(t)) {
      seen.add(t);
      out.push(t);
    }
  }
  return out;
}

export function getProject(): LocalProject {
  return read();
}

export function hasProject(): boolean {
  const p = read();
  return p.cards.length > 0 || p.guests.length > 0 || p.columns.length > 0;
}

export function clear(): void {
  if (typeof localStorage !== "undefined") localStorage.removeItem(KEY);
}

// --- editor (cards / pages) ---

export function listCards(): LocalCard[] {
  return read().cards;
}

export function setCards(cards: LocalCard[]): void {
  const p = read();
  p.cards = cards;
  write(p);
}

export function saveManifest(cardId: string, manifest: Card): LocalCard | null {
  const p = read();
  const card = p.cards.find((c) => c.id === cardId);
  if (!card) return null;
  const parsed = cardSchema.parse({ ...manifest, id: cardId });
  card.manifest = parsed;
  card.name = parsed.name;
  card.backgroundKey = parsed.backgroundKey;
  write(p);
  return card;
}

// --- guests (spreadsheet) ---

export function getColumns(): string[] {
  return read().columns;
}

export function getGuests(): GuestDto[] {
  return read().guests;
}

export function setColumns(columns: string[]): string[] {
  const p = read();
  p.columns = cleanColumns(columns);
  write(p);
  return p.columns;
}

export function upsertGuest(input: {
  id?: string;
  fieldValues: Record<string, string>;
  language: GuestLanguage;
}): GuestDto {
  const p = read();
  if (input.id) {
    const existing = p.guests.find((g) => g.id === input.id);
    if (existing) {
      existing.fieldValues = input.fieldValues;
      existing.language = input.language;
      write(p);
      return existing;
    }
  }
  const created: GuestDto = {
    id: uuid(),
    fieldValues: input.fieldValues,
    language: input.language,
    gender: null,
    maritalStatus: null,
    title: null,
  };
  p.guests.push(created);
  write(p);
  return created;
}

export function deleteGuest(guestId: string): void {
  const p = read();
  p.guests = p.guests.filter((g) => g.id !== guestId);
  write(p);
}

export function importGuests(
  columns: string[],
  guests: { fieldValues: Record<string, string>; language: GuestLanguage }[],
): void {
  const p = read();
  p.columns = cleanColumns([...p.columns, ...columns]);
  for (const g of guests) {
    p.guests.push({
      id: uuid(),
      fieldValues: g.fieldValues,
      language: g.language,
      gender: null,
      maritalStatus: null,
      title: null,
    });
  }
  write(p);
}
