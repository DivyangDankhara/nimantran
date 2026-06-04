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

/**
 * Fonts offered in the editor, grouped by script. These are the real family names registered by
 * the self-hosted @fontsource faces (see src/lib/indic-fonts.ts) so Konva can render them by name.
 */
export const FONT_GROUPS: { label: string; fonts: string[] }[] = [
  { label: "Latin (English)", fonts: ["Noto Serif", "Noto Sans"] },
  { label: "Devanagari (Hindi/Marathi)", fonts: ["Noto Serif Devanagari", "Noto Sans Devanagari"] },
  { label: "Gujarati", fonts: ["Noto Serif Gujarati", "Noto Sans Gujarati"] },
  { label: "Bengali / Assamese", fonts: ["Noto Serif Bengali", "Noto Sans Bengali"] },
  { label: "Gurmukhi (Punjabi)", fonts: ["Noto Serif Gurmukhi", "Noto Sans Gurmukhi"] },
  { label: "Tamil", fonts: ["Noto Serif Tamil", "Noto Sans Tamil"] },
  { label: "Telugu", fonts: ["Noto Serif Telugu", "Noto Sans Telugu"] },
  { label: "Kannada", fonts: ["Noto Serif Kannada", "Noto Sans Kannada"] },
  { label: "Malayalam", fonts: ["Noto Serif Malayalam", "Noto Sans Malayalam"] },
  { label: "Odia", fonts: ["Noto Serif Oriya", "Noto Sans Oriya"] },
];

/** Flat list of every offered family (used to preload faces for the canvas). */
export const FONT_FAMILIES = FONT_GROUPS.flatMap((g) => g.fonts);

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
