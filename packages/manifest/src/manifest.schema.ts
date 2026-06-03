import { z } from "zod";

/**
 * Template manifest — the single source of truth for layout.
 * All geometry is in MILLIMETRES, origin top-left, including bleed.
 * The editor (Konva) and the render worker both consume this; neither invents geometry.
 * See docs/engineering/03 and 06.
 */

export const MANIFEST_VERSION = 1 as const;

/** Non-negative millimetres. */
export const mm = z.number().nonnegative();

/** A rectangle in mm (origin top-left). */
export const rectMmSchema = z
  .object({
    x: mm,
    y: mm,
    width: mm.positive(),
    height: mm.positive(),
  })
  .strict();

/** How a bound field's text behaves when the value doesn't fit the box. */
export const fitPolicySchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("shrink-to-fit"), minFontPt: z.number().positive() }).strict(),
  z.object({ mode: z.literal("wrap"), maxLines: z.number().int().positive() }).strict(),
  z.object({ mode: z.literal("clip") }).strict(),
]);

export const textAlignSchema = z.enum(["left", "center", "right"]);

/** Two-letter content language for per-guest rendering. */
export const languageSchema = z.enum(["gu", "hi", "en"]);

/** A bound text field placed on a card. `key` maps to a guest data column. */
export const templateFieldSchema = z
  .object({
    id: z.string().min(1),
    key: z.string().min(1),
    box: rectMmSchema,
    fontFamily: z.string().min(1),
    fontPt: z.number().positive(),
    color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "expected #rrggbb"),
    align: textAlignSchema.default("left"),
    fit: fitPolicySchema,
  })
  .strict();

/** One card in a template's ordered set (e.g. main invite, mehndi, sangeet). */
export const cardSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    /** Object-storage key of the flat-image background (see docs/engineering/05). */
    backgroundKey: z.string().min(1),
    /** Trim size in mm. */
    size: z.object({ width: mm.positive(), height: mm.positive() }).strict(),
    /** Bleed in mm added on every edge. */
    bleedMm: mm.default(3),
    fields: z.array(templateFieldSchema),
  })
  .strict()
  .superRefine((card, ctx) => {
    const maxW = card.size.width + card.bleedMm * 2;
    const maxH = card.size.height + card.bleedMm * 2;
    for (const f of card.fields) {
      if (f.box.x + f.box.width > maxW || f.box.y + f.box.height > maxH) {
        ctx.addIssue({
          code: "custom",
          message: `field "${f.id}" extends outside the card+bleed bounds`,
        });
      }
    }
  });

export const templateManifestSchema = z
  .object({
    version: z.literal(MANIFEST_VERSION),
    cards: z.array(cardSchema).min(1),
  })
  .strict();
