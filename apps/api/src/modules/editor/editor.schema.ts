import { cardSchema, type Card } from "@nimantran/manifest";
import { z } from "zod";

/** tRPC inputs for the editor. The layout manifest reuses the canonical card schema. */
export const editorProjectInputSchema = z.object({ projectId: z.string().min(1) }).strict();

export const createUploadUrlInputSchema = z
  .object({ projectId: z.string().min(1), contentType: z.string().min(1) })
  .strict();

export const setBackgroundInputSchema = z
  .object({
    projectId: z.string().min(1),
    objectKey: z.string().min(1),
    naturalWidth: z.number().int().positive(),
    naturalHeight: z.number().int().positive(),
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

export interface EditorStateDto {
  projectId: string;
  card: CardDto | null;
}
