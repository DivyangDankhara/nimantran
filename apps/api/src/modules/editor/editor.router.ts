import { guestProcedure, router } from "../../trpc/trpc";
import {
  createUploadUrlInputSchema,
  editorProjectInputSchema,
  saveManifestInputSchema,
  setBackgroundInputSchema,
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
    setBackground: guestProcedure.input(setBackgroundInputSchema).mutation(({ ctx, input }) =>
      editor.setBackground(ctx.userId, input.projectId, {
        objectKey: input.objectKey,
        naturalWidth: input.naturalWidth,
        naturalHeight: input.naturalHeight,
      }),
    ),
    saveManifest: guestProcedure.input(saveManifestInputSchema).mutation(({ ctx, input }) =>
      editor.saveManifest(ctx.userId, input.projectId, {
        cardId: input.cardId,
        manifest: input.manifest,
      }),
    ),
  });
}
