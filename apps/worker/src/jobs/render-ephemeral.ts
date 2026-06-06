import { renderEphemeralJobSchema } from "@nimantran/contracts";
import type { Job } from "bullmq";
import { getObjectBuffer, putObject, redis } from "../clients";
import { mapPool } from "../concurrency";
import { env } from "../env";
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
 * never the DB. Each page's background is fetched once and shared across guests; guests render in
 * parallel (bounded). Progress is reported in Redis.
 */
export async function processRenderEphemeral(job: Job): Promise<void> {
  const payload = renderEphemeralJobSchema.parse(job.data);
  const progressKey = `ephemeral:${payload.batchId}`;

  // The background is identical for every guest — fetch + encode each page once, then reuse.
  const cardAssets = await Promise.all(
    payload.cards.map(async (card) => ({
      manifest: card.manifest,
      dataUri: bufferToDataUri(await getObjectBuffer(card.manifest.backgroundKey)),
    })),
  );

  const rendered = await mapPool(payload.guests, env.RENDER_CONCURRENCY, async (guest, index) => {
    try {
      const pagePdfs: Buffer[] = [];
      for (const { manifest, dataUri } of cardAssets) {
        const html = buildCardHtml(manifest, guest.fieldValues, dataUri);
        const fullW = manifest.size.width + manifest.bleedMm * 2;
        const fullH = manifest.size.height + manifest.bleedMm * 2;
        const page = await renderHtmlToPdf(html, fullW, fullH);
        pagePdfs.push(await setPdfBoxes(page, manifest));
      }
      const pdf = await toCmyk(await mergePdfs(pagePdfs));
      const name = `invitation-${String(index + 1).padStart(3, "0")}.pdf`;
      const key = `ephemeral/${payload.token}/${name}`;
      await putObject(key, pdf, "application/pdf");
      await redis.hincrby(progressKey, "rendered", 1);
      return { key, name };
    } catch (e) {
      await redis.hincrby(progressKey, "failed", 1);
      console.error(
        `[render-ephemeral] ${payload.batchId} guest ${String(index + 1)} failed: ${
          e instanceof Error ? e.message : String(e)
        }`,
      );
      return null;
    }
  });

  const entries = rendered.filter((e): e is { key: string; name: string } => e !== null);
  if (entries.length > 0) {
    const zipKey = `ephemeral/${payload.token}/invitations.zip`;
    await zipObjectsToMinio(entries, zipKey);
    await redis.hset(progressKey, {
      status: "completed",
      zipKey,
      files: JSON.stringify(entries.map((e) => e.name)),
    });
  } else {
    await redis.hset(progressKey, { status: "failed" });
  }
}
