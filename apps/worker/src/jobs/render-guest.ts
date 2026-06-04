import { QUEUE, renderGuestJobSchema } from "@nimantran/contracts";
import type { Job } from "bullmq";
import { getObjectBuffer, putObject } from "../clients";
import {
  getRenderJob,
  loadCard,
  loadGuest,
  markRenderJob,
  recomputeBatchCounts,
  setBatchStatus,
} from "../db-ops";
import { buildCardHtml } from "../render/html";
import { toCmyk } from "../render/cmyk";
import { setPdfBoxes } from "../render/pdf-geometry";
import { renderHtmlToPdf } from "../render/render-pdf";
import { zipQueue } from "../queues";

function bufferToDataUri(buf: Buffer): string {
  const isJpeg = buf[0] === 0xff && buf[1] === 0xd8;
  return `data:${isJpeg ? "image/jpeg" : "image/png"};base64,${buf.toString("base64")}`;
}

/** Render one guest's invitation. Idempotent: an already-rendered job is a no-op (restart-safe). */
export async function processRenderGuest(job: Job): Promise<void> {
  const payload = renderGuestJobSchema.parse(job.data);

  const renderJob = await getRenderJob(payload.idempotencyKey);
  if (!renderJob || renderJob.status === "rendered") return;

  let success = false;
  try {
    const card = await loadCard(payload.projectId);
    if (!card) throw new Error("Project has no card/template to render");
    const guest = await loadGuest(payload.guestId);
    const values = guest?.fieldValues ?? {};

    const background = await getObjectBuffer(card.manifest.backgroundKey);
    const html = buildCardHtml(card.manifest, values, bufferToDataUri(background));
    const fullW = card.manifest.size.width + card.manifest.bleedMm * 2;
    const fullH = card.manifest.size.height + card.manifest.bleedMm * 2;

    let pdf = await renderHtmlToPdf(html, fullW, fullH);
    pdf = await setPdfBoxes(pdf, card.manifest);
    pdf = await toCmyk(pdf);

    const key = `projects/${payload.projectId}/batches/${payload.batchId}/${payload.guestId}.pdf`;
    await putObject(key, pdf, "application/pdf");
    await markRenderJob(payload.idempotencyKey, "rendered");
    success = true;
  } catch (e) {
    await markRenderJob(
      payload.idempotencyKey,
      "failed",
      e instanceof Error ? e.message : String(e),
    );
  }

  // Recompute counts from render_jobs (source of truth) and, when the batch is done, package it.
  const counts = await recomputeBatchCounts(payload.batchId);
  if (counts.total > 0 && counts.rendered + counts.failed >= counts.total) {
    if (counts.rendered > 0) {
      await zipQueue.add(
        QUEUE.packageZip,
        { batchId: payload.batchId, projectId: payload.projectId },
        { jobId: `zip-${payload.batchId}`, removeOnComplete: true, removeOnFail: 50 },
      );
    } else {
      await setBatchStatus(payload.batchId, "failed");
    }
  }

  if (!success) throw new Error("render failed"); // surface to BullMQ for visibility (job already recorded)
}
