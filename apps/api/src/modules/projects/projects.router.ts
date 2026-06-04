import {
  createProjectInputSchema,
  projectIdInputSchema,
  renameProjectInputSchema,
} from "@nimantran/contracts";
import { guestProcedure, router } from "../../trpc/trpc";
import type { ProjectsService } from "./projects.service";

/**
 * Thin tRPC router for projects. Every procedure requires a session (guestProcedure)
 * and is scoped to the caller — the service enforces ownership.
 */
export function createProjectsRouter(projects: ProjectsService) {
  return router({
    list: guestProcedure.query(({ ctx }) => projects.list(ctx.userId)),
    byId: guestProcedure
      .input(projectIdInputSchema)
      .query(({ ctx, input }) => projects.byId(ctx.userId, input.id)),
    create: guestProcedure
      .input(createProjectInputSchema)
      // Guest (anonymous) projects are ephemeral; signed-in ones are persistent.
      .mutation(({ ctx, input }) => projects.create(ctx.userId, input, !ctx.isAnonymous)),
    rename: guestProcedure
      .input(renameProjectInputSchema)
      .mutation(({ ctx, input }) => projects.rename(ctx.userId, input.id, input.name)),
    delete: guestProcedure
      .input(projectIdInputSchema)
      .mutation(({ ctx, input }) => projects.delete(ctx.userId, input.id)),
  });
}
