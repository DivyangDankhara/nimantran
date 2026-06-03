import { index, jsonb, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { timestamps } from "./_columns";
import { languageEnum } from "./enums";
import { projects } from "./projects";

/**
 * Per-guest data. Free-form field values live in JSONB; honorific inputs are real
 * columns (queryable). `includedCardIds` drives conditional multi-function invites
 * (PRODUCT_SCOPE §11, docs/engineering/05).
 */
export const guests = pgTable(
  "guests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    fieldValues: jsonb("field_values").$type<Record<string, string>>().notNull().default({}),
    language: languageEnum("language").notNull().default("en"),
    gender: text("gender"),
    maritalStatus: text("marital_status"),
    title: text("title"),
    includedCardIds: jsonb("included_card_ids").$type<string[]>().notNull().default([]),
    ...timestamps,
  },
  (t) => [index("guests_project_id_idx").on(t.projectId)],
);
