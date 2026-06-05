import { createBatchesRouter } from "../modules/batches/batches.router";
import type { BatchesService } from "../modules/batches/batches.service";
import { createEphemeralRouter } from "../modules/batches/ephemeral.router";
import type { EphemeralService } from "../modules/batches/ephemeral.service";
import { createEditorRouter } from "../modules/editor/editor.router";
import type { EditorService } from "../modules/editor/editor.service";
import { createGuestsRouter } from "../modules/guests/guests.router";
import type { GuestsService } from "../modules/guests/guests.service";
import { createProjectsRouter } from "../modules/projects/projects.router";
import type { ProjectsService } from "../modules/projects/projects.service";
import { publicProcedure, router } from "./trpc";

/** Services the root router needs, resolved from the Nest container at bootstrap. */
export interface AppRouterDeps {
  projects: ProjectsService;
  editor: EditorService;
  guests: GuestsService;
  batches: BatchesService;
  ephemeral: EphemeralService;
}

export function createAppRouter(deps: AppRouterDeps) {
  return router({
    /** Current session (null when not signed in / no guest session). For the client UI. */
    me: publicProcedure.query(({ ctx }) => ctx.user),
    projects: createProjectsRouter(deps.projects),
    editor: createEditorRouter(deps.editor),
    guests: createGuestsRouter(deps.guests),
    batches: createBatchesRouter(deps.batches),
    ephemeral: createEphemeralRouter(deps.ephemeral),
  });
}

/** The contract the web client imports type-only (`@nimantran/api/trpc`). */
export type AppRouter = ReturnType<typeof createAppRouter>;

// Re-exported so the client can name these types (portability; avoids TS2883).
export type { Context, SessionUser } from "./context";
