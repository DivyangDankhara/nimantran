import { guestProcedure, router } from "../../trpc/trpc";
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
    load: guestProcedure
      .input(editorProjectInputSchema)
      .query(({ ctx, input }) => editor.load(ctx.userId, input.projectId)),
    createUploadUrl: guestProcedure
      .input(createUploadUrlInputSchema)
      .mutation(({ ctx, input }) => editor.createUploadUrl(ctx.userId, input.projectId)),
    setPages: guestProcedure
      .input(setTemplatePagesInputSchema)
      .mutation(({ ctx, input }) => editor.setPages(ctx.userId, input.projectId, input.pages)),
    saveManifest: guestProcedure.input(saveManifestInputSchema).mutation(({ ctx, input }) =>
      editor.saveManifest(ctx.userId, input.projectId, {
        cardId: input.cardId,
        manifest: input.manifest,
      }),
    ),
  });
}
