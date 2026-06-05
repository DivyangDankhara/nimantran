import { cardSchema, type Card } from "@nimantran/manifest";
import { z } from "zod";

/** tRPC inputs for the editor. The layout manifest reuses the canonical card schema. */
export const editorProjectInputSchema = z.object({ projectId: z.string().min(1) }).strict();

export const createUploadUrlInputSchema = z
  .object({ projectId: z.string().min(1), contentType: z.string().min(1) })
  .strict();

/** Replace the template's cards with the uploaded pages (one card per page). */
export const setTemplatePagesInputSchema = z
  .object({
    projectId: z.string().min(1),
    pages: z
      .array(
        z.object({
          objectKey: z.string().min(1),
          widthMm: z.number().positive(),
          heightMm: z.number().positive(),
          name: z.string().min(1),
        }),
      )
      .min(1)
      .max(50),
  })
  .strict();

export const saveManifestInputSchema = z
  .object({ projectId: z.string().min(1), cardId: z.string().min(1), manifest: cardSchema })
  .strict();

/** A card as the editor consumes it: the manifest + a presigned URL to its background image. */
export interface CardDto {
  id: string;
  name: string;
  manifest: Card;
  backgroundUrl: string | null;
}

/** The editor's view of a project: its template's ordered cards (pages). */
export interface EditorStateDto {
  projectId: string;
  cards: CardDto[];
}
