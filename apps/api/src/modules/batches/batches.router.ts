import {
  batchIdInputSchema,
  batchesListInputSchema,
  enqueueBatchInputSchema,
} from "@nimantran/contracts";
import { protectedProcedure, router } from "../../trpc/trpc";
import type { BatchesService } from "./batches.service";

/** Thin tRPC router for batches — session + ownership scoped. */
export function createBatchesRouter(batches: BatchesService) {
  return router({
    enqueue: protectedProcedure
      .input(enqueueBatchInputSchema)
      .mutation(({ ctx, input }) => batches.enqueue(ctx.userId, input.projectId)),
    status: protectedProcedure
      .input(batchIdInputSchema)
      .query(({ ctx, input }) => batches.status(ctx.userId, input.batchId)),
    list: protectedProcedure
      .input(batchesListInputSchema)
      .query(({ ctx, input }) => batches.list(ctx.userId, input.projectId)),
  });
}
