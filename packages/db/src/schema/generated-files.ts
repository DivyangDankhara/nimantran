import { boolean, index, integer, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { timestamps } from "./_columns";
import { batches } from "./batches";
import { generatedFileKindEnum } from "./enums";
import { projects } from "./projects";
import { renderJobs } from "./render-jobs";

/** Output PDF/ZIP reference in MinIO — the DB stores keys, not blobs (docs/engineering/05). */
export const generatedFiles = pgTable(
  "generated_files",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    batchId: uuid("batch_id").references(() => batches.id, { onDelete: "cascade" }),
    // null for a ZIP (which packages many render jobs).
    renderJobId: uuid("render_job_id").references(() => renderJobs.id, { onDelete: "cascade" }),
    kind: generatedFileKindEnum("kind").notNull(),
    bucket: text("bucket").notNull(),
    objectKey: text("object_key").notNull(),
    contentType: text("content_type").notNull(),
    checksum: text("checksum"),
    byteSize: integer("byte_size"),
    hasWatermark: boolean("has_watermark").notNull().default(false),
    createdAt: timestamps.createdAt,
  },
  (t) => [
    index("generated_files_project_id_idx").on(t.projectId),
    index("generated_files_batch_id_idx").on(t.batchId),
  ],
);
