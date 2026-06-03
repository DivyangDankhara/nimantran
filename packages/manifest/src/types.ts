import type { z } from "zod";
import type {
  cardSchema,
  fitPolicySchema,
  languageSchema,
  rectMmSchema,
  templateFieldSchema,
  templateManifestSchema,
  textAlignSchema,
} from "./manifest.schema";

export type RectMm = z.infer<typeof rectMmSchema>;
export type FitPolicy = z.infer<typeof fitPolicySchema>;
export type TextAlign = z.infer<typeof textAlignSchema>;
export type Language = z.infer<typeof languageSchema>;
export type TemplateField = z.infer<typeof templateFieldSchema>;
export type Card = z.infer<typeof cardSchema>;
export type TemplateManifest = z.infer<typeof templateManifestSchema>;
