import { Global, Module } from "@nestjs/common";
import { QUEUE } from "@nimantran/contracts";
import { Queue } from "bullmq";
import { loadEnv } from "../../config/env";

/** Injection tokens for the BullMQ producer queues (the worker consumes them). */
export const RENDER_QUEUE = Symbol("RENDER_QUEUE");
export const ZIP_QUEUE = Symbol("ZIP_QUEUE");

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
  ],
  exports: [RENDER_QUEUE, ZIP_QUEUE],
})
export class QueueModule {}
