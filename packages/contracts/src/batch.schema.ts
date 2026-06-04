import { z } from "zod";

export const enqueueBatchInputSchema = z.object({ projectId: z.string().min(1) }).strict();
export const batchIdInputSchema = z.object({ batchId: z.string().min(1) }).strict();
export const batchesListInputSchema = z.object({ projectId: z.string().min(1) }).strict();

export const batchStatusSchema = z.enum(["pending", "running", "completed", "failed"]);
export type BatchStatus = z.infer<typeof batchStatusSchema>;

/** A generation run, with live counts and (when ready) a presigned ZIP download URL. */
export const batchDtoSchema = z.object({
  id: z.string(),
  status: batchStatusSchema,
  totalCount: z.number().int(),
  renderedCount: z.number().int(),
  failedCount: z.number().int(),
  createdAt: z.string(),
  downloadUrl: z.string().nullable(),
});
export type BatchDto = z.infer<typeof batchDtoSchema>;
