import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

/** Create a typed Drizzle client. Access the DB only through the repository layer (docs/engineering/04/05). */
export function createDbClient(connectionString: string) {
  const sql = postgres(connectionString, { max: 10 });
  return drizzle(sql, { schema });
}

export type Database = ReturnType<typeof createDbClient>;
