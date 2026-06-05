import { z } from "zod";

/** BullMQ queue names shared by the API (producer) and the worker (consumer). */
export const QUEUE = {
  renderGuest: "render-guest",
  packageZip: "package-zip",
  renderEphemeral: "render-ephemeral",
} as const;

/** One render job per guest per batch. The idempotency key doubles as the BullMQ jobId. */
export const renderGuestJobSchema = z
  .object({
    batchId: z.string().min(1),
    projectId: z.string().min(1),
    guestId: z.string().min(1),
    idempotencyKey: z.string().min(1),
  })
  .strict();
export type RenderGuestJob = z.infer<typeof renderGuestJobSchema>;

/** Packages a finished batch's per-guest PDFs into a single ZIP. */
export const packageZipJobSchema = z
  .object({ batchId: z.string().min(1), projectId: z.string().min(1) })
  .strict();
export type PackageZipJob = z.infer<typeof packageZipJobSchema>;
