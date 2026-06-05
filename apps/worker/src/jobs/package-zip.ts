import { packageZipJobSchema } from "@nimantran/contracts";
import type { Job } from "bullmq";
import { getRenderedPdfKeys, recordGeneratedFile, setBatchStatus } from "../db-ops";
import { zipObjectsToMinio } from "../zip";

/** Stream all of a batch's per-guest PDFs into one ZIP in MinIO, then mark the batch completed. */
export async function processPackageZip(job: Job): Promise<void> {
  const { batchId, projectId } = packageZipJobSchema.parse(job.data);

  const keys = await getRenderedPdfKeys(batchId);
  if (keys.length === 0) {
    await setBatchStatus(batchId, "failed");
    return;
  }

  const zipKey = `projects/${projectId}/batches/${batchId}/invitations.zip`;
  await zipObjectsToMinio(
    keys.map((key, i) => ({ key, name: `invitation-${String(i + 1).padStart(3, "0")}.pdf` })),
    zipKey,
  );

  await recordGeneratedFile({
    projectId,
    batchId,
    kind: "zip",
    objectKey: zipKey,
    contentType: "application/zip",
  });
  await setBatchStatus(batchId, "completed");
}
