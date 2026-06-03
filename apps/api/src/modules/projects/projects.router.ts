import { createProjectInputSchema } from "@nimantran/contracts";
import { guestProcedure, publicProcedure, router } from "../../trpc/trpc";
import type { ProjectsService } from "./projects.service";

/** Thin tRPC router for projects — validates input, delegates to the service. */
export function createProjectsRouter(projects: ProjectsService) {
  return router({
    list: publicProcedure.query(() => projects.list()),
    // Creating requires at least a guest session (ownership scoping comes next slice).
    create: guestProcedure
      .input(createProjectInputSchema)
      .mutation(({ input }) => projects.create(input)),
  });
}
