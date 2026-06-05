import { renderEphemeralJobSchema } from "@nimantran/contracts";
import type { Job } from "bullmq";
import { getObjectBuffer, putObject, redis } from "../clients";
import { toCmyk } from "../render/cmyk";
import { buildCardHtml } from "../render/html";
import { mergePdfs, setPdfBoxes } from "../render/pdf-geometry";
import { renderHtmlToPdf } from "../render/render-pdf";
import { zipObjectsToMinio } from "../zip";

function bufferToDataUri(buf: Buffer): string {
  const isJpeg = buf[0] === 0xff && buf[1] === 0xd8;
  return `data:${isJpeg ? "image/jpeg" : "image/png"};base64,${buf.toString("base64")}`;
}

/**
 * Guest (ephemeral) render — works entirely from the job payload + temp `ephemeral/{token}/` objects,
 * never the DB. Renders each guest's multi-page invitation, ZIPs them, and reports progress in Redis.
 */
export async function processRenderEphemeral(job: Job): Promise<void> {
  const payload = renderEphemeralJobSchema.parse(job.data);
  const progressKey = `ephemeral:${payload.batchId}`;
  const entries: { key: string; name: string }[] = [];

  for (let gi = 0; gi < payload.guests.length; gi++) {
    const guest = payload.guests[gi]!;
    try {
      const pagePdfs: Buffer[] = [];
      for (const card of payload.cards) {
        const background = await getObjectBuffer(card.manifest.backgroundKey);
        const html = buildCardHtml(card.manifest, guest.fieldValues, bufferToDataUri(background));
        const fullW = card.manifest.size.width + card.manifest.bleedMm * 2;
        const fullH = card.manifest.size.height + card.manifest.bleedMm * 2;
        const rendered = await renderHtmlToPdf(html, fullW, fullH);
        pagePdfs.push(await setPdfBoxes(rendered, card.manifest));
      }
      const pdf = await toCmyk(await mergePdfs(pagePdfs));
      const name = `invitation-${String(gi + 1).padStart(3, "0")}.pdf`;
      const pdfKey = `ephemeral/${payload.token}/${name}`;
      await putObject(pdfKey, pdf, "application/pdf");
      entries.push({ key: pdfKey, name });
      await redis.hincrby(progressKey, "rendered", 1);
    } catch (e) {
      await redis.hincrby(progressKey, "failed", 1);
      console.error(
        `[render-ephemeral] ${payload.batchId} guest ${String(gi + 1)} failed: ${
          e instanceof Error ? e.message : String(e)
        }`,
      );
    }
  }

  if (entries.length > 0) {
    const zipKey = `ephemeral/${payload.token}/invitations.zip`;
    await zipObjectsToMinio(entries, zipKey);
    await redis.hset(progressKey, { status: "completed", zipKey });
  } else {
    await redis.hset(progressKey, { status: "failed" });
  }
}
