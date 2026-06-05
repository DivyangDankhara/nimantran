import {
  createProjectInputSchema,
  projectIdInputSchema,
  renameProjectInputSchema,
} from "@nimantran/contracts";
import { protectedProcedure, router } from "../../trpc/trpc";
import type { ProjectsService } from "./projects.service";

/**
 * Thin tRPC router for projects. Every procedure requires a signed-in user (protectedProcedure) —
 * guests work entirely locally and never persist — and is scoped to the caller (the service
 * enforces ownership). Signed-in projects are always persistent.
 */
export function createProjectsRouter(projects: ProjectsService) {
  return router({
    list: protectedProcedure.query(({ ctx }) => projects.list(ctx.userId)),
    overview: protectedProcedure.query(({ ctx }) => projects.overview(ctx.userId)),
    byId: protectedProcedure
      .input(projectIdInputSchema)
      .query(({ ctx, input }) => projects.byId(ctx.userId, input.id)),
    create: protectedProcedure
      .input(createProjectInputSchema)
      .mutation(({ ctx, input }) => projects.create(ctx.userId, input, true)),
    rename: protectedProcedure
      .input(renameProjectInputSchema)
      .mutation(({ ctx, input }) => projects.rename(ctx.userId, input.id, input.name)),
    delete: protectedProcedure
      .input(projectIdInputSchema)
      .mutation(({ ctx, input }) => projects.delete(ctx.userId, input.id)),
  });
}
