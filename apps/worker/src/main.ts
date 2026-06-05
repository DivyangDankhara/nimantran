import { QUEUE } from "@nimantran/contracts";
import { Worker } from "bullmq";
import { redisConnection } from "./clients";
import { env } from "./env";
import { processPackageZip } from "./jobs/package-zip";
import { processRenderEphemeral } from "./jobs/render-ephemeral";
import { processRenderGuest } from "./jobs/render-guest";
import { closeBrowser } from "./render/render-pdf";
import { sweepEphemeral } from "./sweep";

const SWEEP_INTERVAL_MS = 30 * 60 * 1000;

/**
 * Worker entrypoint. BullMQ workers: render-guest (signed-in per-guest pipeline), package-zip
 * (bundle a batch), and render-ephemeral (guest generation from a payload, no DB). A periodic sweep
 * removes abandoned ephemeral objects. Rendering is per-guest and restart-safe (docs/engineering/06).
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
  const ephemeralWorker = new Worker(QUEUE.renderEphemeral, processRenderEphemeral, {
    connection,
    concurrency: env.RENDER_CONCURRENCY,
  });

  renderWorker.on("failed", (job, err) => {
    console.error(`[render-guest] job ${job?.id ?? "?"} failed: ${err.message}`);
  });
  zipWorker.on("failed", (job, err) => {
    console.error(`[package-zip] job ${job?.id ?? "?"} failed: ${err.message}`);
  });
  ephemeralWorker.on("failed", (job, err) => {
    console.error(`[render-ephemeral] job ${job?.id ?? "?"} failed: ${err.message}`);
  });

  void sweepEphemeral().catch(() => undefined);
  const sweepTimer = setInterval(
    () => void sweepEphemeral().catch(() => undefined),
    SWEEP_INTERVAL_MS,
  );

  console.log(
    `nimantran worker up — render concurrency=${String(env.RENDER_CONCURRENCY)}; queues: ${QUEUE.renderGuest}, ${QUEUE.packageZip}, ${QUEUE.renderEphemeral}`,
  );

  const shutdown = (signal: string): void => {
    console.log(`received ${signal}, draining…`);
    clearInterval(sweepTimer);
    void Promise.allSettled([renderWorker.close(), zipWorker.close(), ephemeralWorker.close()])
      .then(() => closeBrowser())
      .finally(() => process.exit(0));
  };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

main();
