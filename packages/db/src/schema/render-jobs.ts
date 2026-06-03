import { index, pgTable, text, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { timestamps } from "./_columns";
import { batches } from "./batches";
import { renderStatusEnum } from "./enums";
import { guests } from "./guests";

/**
 * One render job per guest per batch. The unique idempotency key lets a re-run be a
 * no-op and a crash re-queue a single guest — never the whole batch (docs/engineering/06).
 */
export const renderJobs = pgTable(
  "render_jobs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    batchId: uuid("batch_id")
      .notNull()
      .references(() => batches.id, { onDelete: "cascade" }),
    guestId: uuid("guest_id")
      .notNull()
      .references(() => guests.id, { onDelete: "cascade" }),
    status: renderStatusEnum("status").notNull().default("pending"),
    idempotencyKey: text("idempotency_key").notNull(),
    failureReason: text("failure_reason"),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("render_jobs_idempotency_key_uq").on(t.idempotencyKey),
    index("render_jobs_batch_status_idx").on(t.batchId, t.status),
  ],
);
