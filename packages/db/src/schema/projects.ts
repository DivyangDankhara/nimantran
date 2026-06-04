import { boolean, index, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";
import { timestamps } from "./_columns";

/**
 * An event. Always belongs to a Better Auth `user` — anonymous (guest) or signed-in.
 * `isPersistent` distinguishes a saved (signed-in) project from an ephemeral guest one.
 * Holds the target CMYK ICC profile (docs/engineering/05, PRODUCT_SCOPE §11).
 */
export const projects = pgTable(
  "projects",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    iccProfile: text("icc_profile").notNull().default("FOGRA39"),
    isPersistent: boolean("is_persistent").notNull().default(false),
    ...timestamps,
  },
  (t) => [index("projects_user_id_idx").on(t.userId)],
);
