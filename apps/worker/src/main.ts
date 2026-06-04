import { QUEUE } from "@nimantran/contracts";
import { Worker } from "bullmq";
import { redisConnection } from "./clients";
import { env } from "./env";
import { processPackageZip } from "./jobs/package-zip";
import { processRenderGuest } from "./jobs/render-guest";
import { closeBrowser } from "./render/render-pdf";

/**
 * Worker entrypoint. Two BullMQ workers: render-guest runs the per-guest pipeline (manifest →
 * Chromium PDF → pdf-lib geometry → Ghostscript CMYK → MinIO), and package-zip bundles a finished
 * batch into one ZIP. Rendering is per-guest and restart-safe (docs/engineering/06).
 */
function main(): void {
  const connection = redisConnection();

  const renderWorker = new Worker(QUEUE.renderGuest, processRenderGuest, {
    connection,
    concurrency: env.RENDER_CONCURRENCY,
  });
  const zipWorker = new Worker(QUEUE.packageZip, processPackageZip, {
    connection,
    concurrency: 1,
  });

  renderWorker.on("failed", (job, err) => {
    console.error(`[render-guest] job ${job?.id ?? "?"} failed: ${err.message}`);
  });
  zipWorker.on("failed", (job, err) => {
    console.error(`[package-zip] job ${job?.id ?? "?"} failed: ${err.message}`);
  });

  console.log(
    `nimantran worker up — render concurrency=${String(env.RENDER_CONCURRENCY)}; queues: ${QUEUE.renderGuest}, ${QUEUE.packageZip}`,
  );

  const shutdown = (signal: string): void => {
    console.log(`received ${signal}, draining…`);
    void Promise.allSettled([renderWorker.close(), zipWorker.close()])
      .then(() => closeBrowser())
      .finally(() => process.exit(0));
  };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

main();
