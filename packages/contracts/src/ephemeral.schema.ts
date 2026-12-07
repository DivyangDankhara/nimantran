import { cardSchema } from "@nimantran/manifest";
import { z } from "zod";
import { guestLanguageSchema } from "./guest.schema";

/**
 * Ephemeral (guest) generation. Guests persist nothing, so they upload page backgrounds to a temp
 * `ephemeral/{token}/…` prefix in object storage and post their manifests + guest values. The worker
 * renders from the payload (no DB rows), tracks progress in Redis, and a TTL sweep cleans up.
 */

/** A card to render: its manifest (backgroundKey points at a temp ephemeral object). */
export const ephemeralCardSchema = z.object({ manifest: cardSchema }).strict();

export const ephemeralGuestSchema = z
  .object({
    fieldValues: z.record(z.string(), z.string()),
    language: guestLanguageSchema.default("en"),
  })
  .strict();

/** Presigned upload for a temp background (the key must live under `ephemeral/`). */
export const ephemeralUploadInputSchema = z
  .object({ key: z.string().min(1).max(300), contentType: z.string().min(1) })
  .strict();

/** Client → API: render these cards for these guests (backgrounds already uploaded under the token). */
export const enqueueEphemeralInputSchema = z
  .object({
    /** Client-generated (a UUID in the web app); it becomes part of storage keys, so no `/` or `.`. */
    token: z.string().regex(/^[A-Za-z0-9_-]{8,100}$/, "expected 8-100 letters, digits, - or _"),
    cards: z.array(ephemeralCardSchema).min(1).max(50),
    guests: z.array(ephemeralGuestSchema).min(1).max(500),
  })
  .strict();
export type EnqueueEphemeralInput = z.infer<typeof enqueueEphemeralInputSchema>;

export const ephemeralStatusInputSchema = z.object({ batchId: z.string().min(1) }).strict();

export const ephemeralStatusSchema = z.enum(["running", "completed", "failed"]);

export const ephemeralBatchDtoSchema = z.object({
  batchId: z.string(),
  status: ephemeralStatusSchema,
  total: z.number().int(),
  rendered: z.number().int(),
  failed: z.number().int(),
  /** Presigned ZIP of all PDFs (when there's more than one). */
  downloadUrl: z.string().nullable(),
  /** Per-guest PDFs with presigned download URLs (in render order). */
  files: z.array(z.object({ name: z.string(), url: z.string() })),
});
export type EphemeralBatchDto = z.infer<typeof ephemeralBatchDtoSchema>;

/** The BullMQ job payload (API producer → worker consumer). */
export const renderEphemeralJobSchema = z
  .object({
    batchId: z.string().min(1),
    token: z.string().min(1),
    cards: z.array(ephemeralCardSchema).min(1),
    guests: z.array(ephemeralGuestSchema).min(1),
  })
  .strict();
export type RenderEphemeralJob = z.infer<typeof renderEphemeralJobSchema>;
