import { index, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { timestamps } from "./_columns";
import { projects } from "./projects";

/** A template belongs to a Project and owns an ordered set of Cards (see cards.ts). */
export const templates = pgTable(
  "templates",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    ...timestamps,
  },
  (t) => [index("templates_project_id_idx").on(t.projectId)],
);
