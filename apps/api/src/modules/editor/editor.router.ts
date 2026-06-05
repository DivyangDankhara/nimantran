import { protectedProcedure, router } from "../../trpc/trpc";
import {
  createUploadUrlInputSchema,
  editorProjectInputSchema,
  saveManifestInputSchema,
  setTemplatePagesInputSchema,
} from "./editor.schema";
import type { EditorService } from "./editor.service";

/** Thin tRPC router for the template editor — every procedure is session + ownership scoped. */
export function createEditorRouter(editor: EditorService) {
  return router({
    load: protectedProcedure
      .input(editorProjectInputSchema)
      .query(({ ctx, input }) => editor.load(ctx.userId, input.projectId)),
    createUploadUrl: protectedProcedure
      .input(createUploadUrlInputSchema)
      .mutation(({ ctx, input }) => editor.createUploadUrl(ctx.userId, input.projectId)),
    setPages: protectedProcedure
      .input(setTemplatePagesInputSchema)
      .mutation(({ ctx, input }) => editor.setPages(ctx.userId, input.projectId, input.pages)),
    saveManifest: protectedProcedure.input(saveManifestInputSchema).mutation(({ ctx, input }) =>
      editor.saveManifest(ctx.userId, input.projectId, {
        cardId: input.cardId,
        manifest: input.manifest,
      }),
    ),
  });
}
