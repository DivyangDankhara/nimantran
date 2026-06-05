import { z } from "zod";
import { batchStatusSchema } from "./batch.schema";

/** Input to create a project. Shared by web (form) and api (tRPC input). */
export const createProjectInputSchema = z
  .object({
    name: z.string().min(1).max(200),
    iccProfile: z.string().min(1).default("FOGRA39"),
  })
  .strict();

export type CreateProjectInput = z.infer<typeof createProjectInputSchema>;

/** Reference a single project by id. */
export const projectIdInputSchema = z.object({ id: z.string().min(1) }).strict();
export type ProjectIdInput = z.infer<typeof projectIdInputSchema>;

/** Rename a project. */
export const renameProjectInputSchema = z
  .object({ id: z.string().min(1), name: z.string().min(1).max(200) })
  .strict();
export type RenameProjectInput = z.infer<typeof renameProjectInputSchema>;

/** API representation of a project (the wire shape the client receives). */
export const projectDtoSchema = z.object({
  id: z.string(),
  name: z.string(),
  iccProfile: z.string(),
  isPersistent: z.boolean(),
  createdAt: z.string(), // ISO 8601
});

export type ProjectDto = z.infer<typeof projectDtoSchema>;

/** A compact summary of a project's most recent generation, for the dashboard. */
export const lastBatchSummarySchema = z.object({
  id: z.string(),
  status: batchStatusSchema,
  totalCount: z.number().int(),
  createdAt: z.string(),
});

/** A project enriched with dashboard stats: page/guest counts, a thumbnail, and last generation. */
export const projectOverviewDtoSchema = z.object({
  id: z.string(),
  name: z.string(),
  createdAt: z.string(),
  pageCount: z.number().int(),
  guestCount: z.number().int(),
  thumbnailUrl: z.string().nullable(),
  lastBatch: lastBatchSummarySchema.nullable(),
});

export type ProjectOverviewDto = z.infer<typeof projectOverviewDtoSchema>;
