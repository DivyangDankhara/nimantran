/**
 * Re-export the Drizzle query operators repositories need, so every package shares ONE
 * drizzle-orm instance. (Importing drizzle-orm directly in apps can resolve a second,
 * peer-keyed copy whose types are nominally incompatible.) See docs/engineering/05.
 */
export { and, asc, desc, eq, gt, gte, ilike, inArray, lt, lte, ne, or, sql } from "drizzle-orm";
