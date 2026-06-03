import { Queue } from "bullmq";
import { QUEUES } from "./queues";

/**
 * Worker entrypoint (skeleton). The render-guest Worker — layout (shared with the editor
 * via @nimantran/manifest) → Chromium PDF → pdf-lib geometry → Ghostscript ICC CMYK →
 * watermark — is built in Phase 3 (docs/engineering/06). Here we only register the queue.
 *
 * BullMQ owns its own ioredis connection; we pass connection options (not an instance)
 * so there is one place that maps REDIS_URL → host/port.
 */
const redisUrl = new URL(process.env.REDIS_URL ?? "redis://localhost:6379");

async function bootstrap(): Promise<void> {
  const renderQueue = new Queue(QUEUES.renderGuest, {
    connection: { host: redisUrl.hostname, port: Number(redisUrl.port) || 6379 },
  });
  await renderQueue.waitUntilReady();
}

void bootstrap();
