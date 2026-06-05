import { z } from "zod";

/** Per-guest content language (mirrors the DB enum + manifest language). */
export const guestLanguageSchema = z.enum(["gu", "hi", "en"]);
export type GuestLanguage = z.infer<typeof guestLanguageSchema>;

/** API representation of a guest. */
export const guestDtoSchema = z.object({
  id: z.string(),
  fieldValues: z.record(z.string(), z.string()),
  language: guestLanguageSchema,
  gender: z.string().nullable(),
  maritalStatus: z.string().nullable(),
  title: z.string().nullable(),
});
export type GuestDto = z.infer<typeof guestDtoSchema>;

/** Input for a single guest (manual add/edit). Omit `id` to create. */
export const guestInputSchema = z
  .object({
    id: z.string().min(1).optional(),
    fieldValues: z.record(z.string(), z.string()).default({}),
    language: guestLanguageSchema.default("en"),
    gender: z.string().nullable().optional(),
    maritalStatus: z.string().nullable().optional(),
    title: z.string().nullable().optional(),
  })
  .strict();
export type GuestInput = z.infer<typeof guestInputSchema>;

export const guestsListInputSchema = z.object({ projectId: z.string().min(1) }).strict();

/** The guest spreadsheet: ordered columns + the rows. Columns are stored per project. */
export const guestsListResultSchema = z.object({
  columns: z.array(z.string()),
  guests: z.array(guestDtoSchema),
});
export type GuestsListResult = z.infer<typeof guestsListResultSchema>;

export const upsertGuestInputSchema = z
  .object({ projectId: z.string().min(1), guest: guestInputSchema })
  .strict();

export const deleteGuestInputSchema = z
  .object({ projectId: z.string().min(1), guestId: z.string().min(1) })
  .strict();

/** Set the ordered column list for the project's guest spreadsheet (add/rename/reorder/remove). */
export const setGuestColumnsInputSchema = z
  .object({ projectId: z.string().min(1), columns: z.array(z.string()).max(100) })
  .strict();

/** Bulk import from a parsed CSV/XLSX — columns are the file headers; rows import as-is. */
export const importGuestsInputSchema = z
  .object({
    projectId: z.string().min(1),
    columns: z.array(z.string()).max(100).default([]),
    guests: z
      .array(
        z.object({
          fieldValues: z.record(z.string(), z.string()),
          language: guestLanguageSchema.default("en"),
        }),
      )
      .max(5000),
  })
  .strict();
export type ImportGuestsInput = z.infer<typeof importGuestsInputSchema>;
