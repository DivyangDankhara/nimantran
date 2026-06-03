import { createProjectsRouter } from "../modules/projects/projects.router";
import type { ProjectsService } from "../modules/projects/projects.service";
import { router } from "./trpc";

/** Services the root router needs, resolved from the Nest container at bootstrap. */
export interface AppRouterDeps {
  projects: ProjectsService;
}

export function createAppRouter(deps: AppRouterDeps) {
  return router({
    projects: createProjectsRouter(deps.projects),
  });
}

/** The contract the web client imports type-only (`@nimantran/api/trpc`). */
export type AppRouter = ReturnType<typeof createAppRouter>;

// Re-exported so the client can name the tRPC context type (portability; avoids TS2883).
export type { Context } from "./context";
