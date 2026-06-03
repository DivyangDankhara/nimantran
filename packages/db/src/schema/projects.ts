import { boolean, index, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { timestamps } from "./_columns";
import { users } from "./users";

/**
 * An event. Belongs to a User, OR is session-scoped + ephemeral in guest mode.
 * Holds the target CMYK ICC profile (docs/engineering/05, PRODUCT_SCOPE §11).
 */
export const projects = pgTable(
  "projects",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // null in guest mode; sign-in promotes the project by setting this.
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
    // set for anonymous/guest-session projects (mutually exclusive with userId in practice).
    guestSessionId: text("guest_session_id"),
    name: text("name").notNull(),
    iccProfile: text("icc_profile").notNull().default("FOGRA39"),
    isPersistent: boolean("is_persistent").notNull().default(false),
    ...timestamps,
  },
  (t) => [
    index("projects_user_id_idx").on(t.userId),
    index("projects_guest_session_idx").on(t.guestSessionId),
  ],
);
