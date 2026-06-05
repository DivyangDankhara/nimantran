import { Global, Module } from "@nestjs/common";
import { QUEUE } from "@nimantran/contracts";
import { Queue } from "bullmq";
import IORedis from "ioredis";
import { loadEnv } from "../../config/env";

/** Injection tokens for the BullMQ producer queues + a Redis client (ephemeral progress). */
export const RENDER_QUEUE = Symbol("RENDER_QUEUE");
export const ZIP_QUEUE = Symbol("ZIP_QUEUE");
export const EPHEMERAL_QUEUE = Symbol("EPHEMERAL_QUEUE");
export const REDIS = Symbol("REDIS");

function redisConnection() {
  const url = new URL(loadEnv().REDIS_URL);
  return { host: url.hostname, port: Number(url.port) || 6379 };
}

@Global()
@Module({
  providers: [
    {
      provide: RENDER_QUEUE,
      useFactory: () => new Queue(QUEUE.renderGuest, { connection: redisConnection() }),
    },
    {
      provide: ZIP_QUEUE,
      useFactory: () => new Queue(QUEUE.packageZip, { connection: redisConnection() }),
    },
    {
      provide: EPHEMERAL_QUEUE,
      useFactory: () => new Queue(QUEUE.renderEphemeral, { connection: redisConnection() }),
    },
    {
      provide: REDIS,
      useFactory: () => new IORedis(loadEnv().REDIS_URL),
    },
  ],
  exports: [RENDER_QUEUE, ZIP_QUEUE, EPHEMERAL_QUEUE, REDIS],
})
export class QueueModule {}
