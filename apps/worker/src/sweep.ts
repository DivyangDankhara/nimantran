import { BUCKET, minio } from "./clients";

const TTL_MS = 2 * 60 * 60 * 1000; // ephemeral objects live at most 2h

/** Delete temp ephemeral objects older than the TTL (guest generations leave no other trace). */
export async function sweepEphemeral(): Promise<void> {
  const cutoff = Date.now() - TTL_MS;
  const toRemove: string[] = [];
  const stream = minio.listObjectsV2(BUCKET, "ephemeral/", true) as AsyncIterable<{
    name?: string;
    lastModified?: Date;
  }>;
  for await (const obj of stream) {
    if (obj.name && obj.lastModified && obj.lastModified.getTime() < cutoff) {
      toRemove.push(obj.name);
    }
  }
  if (toRemove.length > 0) await minio.removeObjects(BUCKET, toRemove);
}
