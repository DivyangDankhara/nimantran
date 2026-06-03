import { createProjectInputSchema } from "@nimantran/contracts";
import { publicProcedure, router } from "../../trpc/trpc";
import type { ProjectsService } from "./projects.service";

/** Thin tRPC router for projects — validates input, delegates to the service. */
export function createProjectsRouter(projects: ProjectsService) {
  return router({
    list: publicProcedure.query(() => projects.list()),
    create: publicProcedure
      .input(createProjectInputSchema)
      .mutation(({ input }) => projects.create(input)),
  });
}
