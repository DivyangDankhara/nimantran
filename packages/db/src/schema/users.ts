import { pgTable, text, uuid } from "drizzle-orm/pg-core";
import { timestamps } from "./_columns";

/** Account / owner. Optional in guest mode (a guest Project has no userId). */
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(), // TODO(phase-0): UUID v7 (sortable)
  email: text("email").notNull().unique(),
  name: text("name"),
  ...timestamps,
});
