import { z } from "zod";

/**
 * Job payload for the per-guest render. Carries ids + correlation id, not blobs —
 * the worker fetches inputs from Postgres/MinIO. Validated at enqueue and again at the
 * top of the processor (docs/engineering/06).
 */
export const renderGuestPayloadSchema = z
  .object({
    batchId: z.string().min(1),
    guestId: z.string().min(1),
    // Stable key matching render_jobs.idempotency_key (e.g. `${batchId}:${guestId}`).
    idempotencyKey: z.string().min(1),
    correlationId: z.string().min(1),
    hasWatermark: z.boolean(),
  })
  .strict();

export type RenderGuestPayload = z.infer<typeof renderGuestPayloadSchema>;
