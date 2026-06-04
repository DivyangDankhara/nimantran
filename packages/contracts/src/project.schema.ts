import { z } from "zod";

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
