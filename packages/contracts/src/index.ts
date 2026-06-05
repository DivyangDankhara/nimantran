import { z } from "zod";

/**
 * Cross-boundary contracts shared between web and api (see docs/engineering/04).
 *
 * Shared Zod input/output schemas live here. The tRPC `AppRouter` *type* is exported
 * from the server (`@nimantran/api/trpc`) and imported type-only by the client — it is
 * NOT re-exported here, to avoid a contracts → api dependency cycle.
 */

export const paginationInputSchema = z
  .object({
    cursor: z.string().optional(),
    limit: z.number().int().min(1).max(100).default(20),
  })
  .strict();

export type PaginationInput = z.infer<typeof paginationInputSchema>;

export * from "./project.schema";
export * from "./guest.schema";
export * from "./batch.schema";
export * from "./ephemeral.schema";
export * from "./jobs";
