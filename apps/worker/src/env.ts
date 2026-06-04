import { z } from "zod";

/** Validated worker environment. Local defaults mirror infra/docker (docs/engineering/01). */
const envSchema = z.object({
  DATABASE_URL: z
    .string()
    .min(1)
    .default("postgresql://nimantran:nimantran@localhost:5432/nimantran"),
  REDIS_URL: z.string().min(1).default("redis://localhost:6379"),
  MINIO_ENDPOINT: z.string().min(1).default("http://localhost:9000"),
  MINIO_ACCESS_KEY: z.string().min(1).default("nimantran"),
  MINIO_SECRET_KEY: z.string().min(1).default("nimantran-secret"),
  MINIO_BUCKET: z.string().min(1).default("nimantran-local"),
  RENDER_CONCURRENCY: z.coerce.number().int().positive().default(2),
});

export const env = envSchema.parse(process.env);
