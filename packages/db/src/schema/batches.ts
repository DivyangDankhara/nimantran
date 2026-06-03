import { index, integer, pgTable, uuid } from "drizzle-orm/pg-core";
import { timestamps } from "./_columns";
import { batchStatusEnum } from "./enums";
import { projects } from "./projects";

/** A generation run; tracks status and counts the API reads for live progress. */
export const batches = pgTable(
  "batches",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    status: batchStatusEnum("status").notNull().default("pending"),
    totalCount: integer("total_count").notNull().default(0),
    renderedCount: integer("rendered_count").notNull().default(0),
    failedCount: integer("failed_count").notNull().default(0),
    ...timestamps,
  },
  (t) => [index("batches_project_id_idx").on(t.projectId)],
);
