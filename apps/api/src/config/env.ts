import { z } from "zod";

/**
 * Validated environment. Parsed once at boot; feature code never reads process.env
 * directly (docs/engineering/01). Local defaults mirror infra/docker so the API boots
 * against the local stack without a .env during the local phase.
 */
const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  API_PORT: z.coerce.number().int().positive().default(3001),
  DATABASE_URL: z
    .string()
    .min(1)
    .default("postgresql://nimantran:nimantran@localhost:5432/nimantran"),
  REDIS_URL: z.string().min(1).default("redis://localhost:6379"),
  WEB_URL: z.string().min(1).default("http://localhost:3000"),
  // Better Auth: server base URL (this API) + signing secret.
  AUTH_URL: z.string().min(1).default("http://localhost:3001"),
  AUTH_SECRET: z.string().min(1).default("dev-only-secret-change-me-0123456789abcdef"),
});

export type Env = z.infer<typeof envSchema>;

export function loadEnv(): Env {
  return envSchema.parse(process.env);
}
