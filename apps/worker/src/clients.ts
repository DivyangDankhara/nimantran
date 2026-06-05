import type { Readable } from "node:stream";
import { createDbClient, type Database } from "@nimantran/db";
import IORedis from "ioredis";
import { Client as MinioClient } from "minio";
import { env } from "./env";

export const db: Database = createDbClient(env.DATABASE_URL);

/** Redis client for ephemeral progress writes (separate from the BullMQ connection). */
export const redis = new IORedis(env.REDIS_URL);

const minioUrl = new URL(env.MINIO_ENDPOINT);
export const minio = new MinioClient({
  endPoint: minioUrl.hostname,
  port: Number(minioUrl.port) || (minioUrl.protocol === "https:" ? 443 : 80),
  useSSL: minioUrl.protocol === "https:",
  accessKey: env.MINIO_ACCESS_KEY,
  secretKey: env.MINIO_SECRET_KEY,
});
export const BUCKET = env.MINIO_BUCKET;

export function redisConnection() {
  const url = new URL(env.REDIS_URL);
  return { host: url.hostname, port: Number(url.port) || 6379 };
}

export async function getObjectBuffer(key: string): Promise<Buffer> {
  const stream = await minio.getObject(BUCKET, key);
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk as Buffer));
  return Buffer.concat(chunks);
}

export function getObjectStream(key: string): Promise<Readable> {
  return minio.getObject(BUCKET, key);
}

export async function putObject(key: string, body: Buffer, contentType: string): Promise<void> {
  await minio.putObject(BUCKET, key, body, body.length, { "Content-Type": contentType });
}
