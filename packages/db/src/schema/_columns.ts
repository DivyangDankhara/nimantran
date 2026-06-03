import { timestamp } from "drizzle-orm/pg-core";

/** Standard tz-aware timestamps present on every table (docs/engineering/05). */
export const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
};
