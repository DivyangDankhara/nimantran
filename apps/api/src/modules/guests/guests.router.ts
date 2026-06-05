import {
  deleteGuestInputSchema,
  guestsListInputSchema,
  importGuestsInputSchema,
  setGuestColumnsInputSchema,
  upsertGuestInputSchema,
} from "@nimantran/contracts";
import { guestProcedure, router } from "../../trpc/trpc";
import type { GuestsService } from "./guests.service";

/** Thin tRPC router for guests — session + ownership scoped. */
export function createGuestsRouter(guests: GuestsService) {
  return router({
    list: guestProcedure
      .input(guestsListInputSchema)
      .query(({ ctx, input }) => guests.list(ctx.userId, input.projectId)),
    setColumns: guestProcedure
      .input(setGuestColumnsInputSchema)
      .mutation(({ ctx, input }) => guests.setColumns(ctx.userId, input.projectId, input.columns)),
    import: guestProcedure
      .input(importGuestsInputSchema)
      .mutation(({ ctx, input }) =>
        guests.import(ctx.userId, input.projectId, input.columns, input.guests),
      ),
    upsert: guestProcedure
      .input(upsertGuestInputSchema)
      .mutation(({ ctx, input }) => guests.upsert(ctx.userId, input.projectId, input.guest)),
    delete: guestProcedure
      .input(deleteGuestInputSchema)
      .mutation(({ ctx, input }) => guests.delete(ctx.userId, input.projectId, input.guestId)),
  });
}
