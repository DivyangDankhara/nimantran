import { index, integer, jsonb, pgTable, text, uuid } from "drizzle-orm/pg-core";
import type { Card } from "@nimantran/manifest";
import { timestamps } from "./_columns";
import { templates } from "./templates";

/**
 * One card in a template's ordered set (e.g. main invite, mehndi, sangeet).
 * The layout manifest (JSONB) is the source of truth for geometry and bound fields —
 * it is always validated against @nimantran/manifest's cardSchema on read/write
 * (docs/engineering/05). Fields are embedded in the manifest, not a separate table.
 */
export const cards = pgTable(
  "cards",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    templateId: uuid("template_id")
      .notNull()
      .references(() => templates.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    position: integer("position").notNull(),
    backgroundKey: text("background_key").notNull(),
    manifest: jsonb("manifest").$type<Card>().notNull(),
    ...timestamps,
  },
  (t) => [index("cards_template_id_idx").on(t.templateId)],
);
