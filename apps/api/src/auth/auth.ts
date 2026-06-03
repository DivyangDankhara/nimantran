import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { anonymous } from "better-auth/plugins";
import { createDbClient, schema } from "@nimantran/db";
import { loadEnv } from "../config/env";

const env = loadEnv();
const db = createDbClient(env.DATABASE_URL);

/**
 * Better Auth instance — the identity source of truth (docs/engineering/04). Email/password
 * for signed-in users; the anonymous plugin issues guest sessions that can be promoted on
 * sign-in (promotion + project ownership transfer are wired in the follow-up slice).
 */
export const auth = betterAuth({
  baseURL: env.AUTH_URL,
  secret: env.AUTH_SECRET,
  trustedOrigins: [env.WEB_URL],
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),
  emailAndPassword: { enabled: true },
  plugins: [anonymous()],
});
