import { Global, Module } from "@nestjs/common";
import { createDbClient, type Database } from "@nimantran/db";
import { loadEnv } from "../config/env";

/** Injection token for the Drizzle client. */
export const DATABASE = Symbol("DATABASE");

/**
 * Provides the single Drizzle client app-wide. Repositories inject DATABASE; nothing
 * else touches the connection (docs/engineering/05).
 */
@Global()
@Module({
  providers: [
    {
      provide: DATABASE,
      useFactory: (): Database => createDbClient(loadEnv().DATABASE_URL),
    },
  ],
  exports: [DATABASE],
})
export class DatabaseModule {}
