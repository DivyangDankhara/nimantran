import type { Card, TemplateField } from "@nimantran/manifest";

/** Shared mm↔px geometry so the editor and the preview render the manifest identically. */
export const DISPLAY_MAX_WIDTH = 520;
export const PT_TO_MM = 0.352778; // 1 point = 1/72 inch

export const CARD_PRESETS = [
  { label: "5×7 in (portrait)", width: 127, height: 178 },
  { label: "A5 portrait", width: 148, height: 210 },
  { label: "A6 portrait", width: 105, height: 148 },
  { label: "Square 6 in", width: 152, height: 152 },
  { label: "5×7 in (landscape)", width: 178, height: 127 },
] as const;

export const FONT_FAMILIES = [
  "Noto Serif",
  "Noto Sans",
  "Cormorant Garamond",
  "Noto Serif Devanagari",
  "Noto Serif Gujarati",
  "serif",
  "sans-serif",
];

export interface CardGeometry {
  scale: number; // px per mm
  fullW: number; // mm including bleed
  fullH: number;
  stageW: number; // px
  stageH: number;
  mm: (v: number) => number; // mm -> px
}

export function cardGeometry(card: Card, maxWidth = DISPLAY_MAX_WIDTH): CardGeometry {
  const fullW = card.size.width + card.bleedMm * 2;
  const fullH = card.size.height + card.bleedMm * 2;
  const scale = maxWidth / fullW;
  return {
    scale,
    fullW,
    fullH,
    stageW: Math.round(fullW * scale),
    stageH: Math.round(fullH * scale),
    mm: (v: number) => v * scale,
  };
}

export const fieldFontPx = (field: TemplateField, scale: number): number =>
  field.fontPt * PT_TO_MM * scale;

/** Editor shows the binding; preview shows the resolved value (falling back to the binding). */
export function resolveFieldText(field: TemplateField, values?: Record<string, string>): string {
  if (!values) return `{{${field.key}}}`;
  const v = values[field.key];
  return v && v.length > 0 ? v : `{{${field.key}}}`;
}

export const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);
export const round2 = (v: number) => Math.round(v * 100) / 100;

/** Keep a field's box inside the card+bleed bounds (so the manifest stays valid). */
export function clampFieldToBounds(field: TemplateField, card: Card): TemplateField {
  const fullW = card.size.width + card.bleedMm * 2;
  const fullH = card.size.height + card.bleedMm * 2;
  const width = clamp(field.box.width, 1, fullW);
  const height = clamp(field.box.height, 1, fullH);
  return {
    ...field,
    box: {
      width,
      height,
      x: clamp(field.box.x, 0, Math.max(0, fullW - width)),
      y: clamp(field.box.y, 0, Math.max(0, fullH - height)),
    },
  };
}
