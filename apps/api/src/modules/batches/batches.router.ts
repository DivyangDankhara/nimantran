import {
  batchIdInputSchema,
  batchesListInputSchema,
  enqueueBatchInputSchema,
} from "@nimantran/contracts";
import { guestProcedure, router } from "../../trpc/trpc";
import type { BatchesService } from "./batches.service";

/** Thin tRPC router for batches — session + ownership scoped. */
export function createBatchesRouter(batches: BatchesService) {
  return router({
    enqueue: guestProcedure
      .input(enqueueBatchInputSchema)
      .mutation(({ ctx, input }) => batches.enqueue(ctx.userId, input.projectId)),
    status: guestProcedure
      .input(batchIdInputSchema)
      .query(({ ctx, input }) => batches.status(ctx.userId, input.batchId)),
    list: guestProcedure
      .input(batchesListInputSchema)
      .query(({ ctx, input }) => batches.list(ctx.userId, input.projectId)),
  });
}
