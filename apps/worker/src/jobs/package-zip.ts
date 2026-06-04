import { packageZipJobSchema } from "@nimantran/contracts";
import archiver from "archiver";
import type { Job } from "bullmq";
import { BUCKET, getObjectStream, minio } from "../clients";
import { getRenderedPdfKeys, recordGeneratedFile, setBatchStatus } from "../db-ops";

/** Stream all of a batch's per-guest PDFs into one ZIP in MinIO, then mark the batch completed. */
export async function processPackageZip(job: Job): Promise<void> {
  const { batchId, projectId } = packageZipJobSchema.parse(job.data);

  const keys = await getRenderedPdfKeys(batchId);
  if (keys.length === 0) {
    await setBatchStatus(batchId, "failed");
    return;
  }

  const zipKey = `projects/${projectId}/batches/${batchId}/invitations.zip`;
  const archive = archiver("zip", { zlib: { level: 9 } });

  // Stream the archive straight into MinIO (never buffer the whole ZIP — PRODUCT_SCOPE §10).
  const upload = minio.putObject(BUCKET, zipKey, archive, undefined, {
    "Content-Type": "application/zip",
  });

  let index = 1;
  for (const key of keys) {
    const stream = await getObjectStream(key);
    archive.append(stream, { name: `invitation-${String(index).padStart(3, "0")}.pdf` });
    index += 1;
  }
  await archive.finalize();
  await upload;

  await recordGeneratedFile({
    projectId,
    batchId,
    kind: "zip",
    objectKey: zipKey,
    contentType: "application/zip",
  });
  await setBatchStatus(batchId, "completed");
}
