import {
  enqueueEphemeralInputSchema,
  ephemeralStatusInputSchema,
  ephemeralUploadInputSchema,
} from "@nimantran/contracts";
import { publicProcedure, router } from "../../trpc/trpc";
import type { EphemeralService } from "./ephemeral.service";

/** Public (no session) ephemeral generation for guests — persists nothing to the DB. */
export function createEphemeralRouter(ephemeral: EphemeralService) {
  return router({
    uploadUrl: publicProcedure
      .input(ephemeralUploadInputSchema)
      .mutation(({ input }) => ephemeral.uploadUrl(input)),
    enqueue: publicProcedure
      .input(enqueueEphemeralInputSchema)
      .mutation(({ input }) => ephemeral.enqueue(input)),
    status: publicProcedure
      .input(ephemeralStatusInputSchema)
      .query(({ input }) => ephemeral.status(input.batchId)),
  });
}
