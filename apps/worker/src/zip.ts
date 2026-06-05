import archiver from "archiver";
import { BUCKET, getObjectStream, minio } from "./clients";

/** Stream the given MinIO objects into one ZIP in MinIO (never buffers the whole archive). */
export async function zipObjectsToMinio(
  entries: { key: string; name: string }[],
  zipKey: string,
): Promise<void> {
  const archive = archiver("zip", { zlib: { level: 9 } });
  const upload = minio.putObject(BUCKET, zipKey, archive, undefined, {
    "Content-Type": "application/zip",
  });
  for (const entry of entries) {
    const stream = await getObjectStream(entry.key);
    archive.append(stream, { name: entry.name });
  }
  await archive.finalize();
  await upload;
}
