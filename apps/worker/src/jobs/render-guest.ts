import { QUEUE, renderGuestJobSchema } from "@nimantran/contracts";
import type { Job } from "bullmq";
import { getObjectBuffer, putObject } from "../clients";
import {
  getRenderJob,
  loadCards,
  loadGuest,
  markRenderJob,
  recomputeBatchCounts,
  setBatchStatus,
} from "../db-ops";
import { buildCardHtml } from "../render/html";
import { toCmyk } from "../render/cmyk";
import { mergePdfs, setPdfBoxes } from "../render/pdf-geometry";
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
    const cards = await loadCards(payload.projectId);
    if (cards.length === 0) throw new Error("Project has no template pages to render");
    const guest = await loadGuest(payload.guestId);
    const values = guest?.fieldValues ?? {};

    // Render each page (card) to its own boxed PDF, then merge into one multi-page document.
    const pagePdfs: Buffer[] = [];
    for (const card of cards) {
      const background = await getObjectBuffer(card.manifest.backgroundKey);
      const html = buildCardHtml(card.manifest, values, bufferToDataUri(background));
      const fullW = card.manifest.size.width + card.manifest.bleedMm * 2;
      const fullH = card.manifest.size.height + card.manifest.bleedMm * 2;
      const rendered = await renderHtmlToPdf(html, fullW, fullH);
      pagePdfs.push(await setPdfBoxes(rendered, card.manifest));
    }

    const merged = await mergePdfs(pagePdfs);
    const pdf = await toCmyk(merged);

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
