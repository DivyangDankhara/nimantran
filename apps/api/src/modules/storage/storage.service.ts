import { Injectable, type OnModuleInit } from "@nestjs/common";
import { Client } from "minio";
import { loadEnv } from "../../config/env";

/**
 * Object storage (MinIO). The only place that talks to the S3 API — features get
 * presigned URLs so bytes flow browser ⇄ storage directly, never through this process
 * (docs/engineering/05/06). The DB stores object keys, not blobs.
 */
@Injectable()
export class StorageService implements OnModuleInit {
  private readonly client: Client;
  private readonly bucket: string;

  constructor() {
    const env = loadEnv();
    const url = new URL(env.MINIO_ENDPOINT);
    this.client = new Client({
      endPoint: url.hostname,
      port: Number(url.port) || (url.protocol === "https:" ? 443 : 80),
      useSSL: url.protocol === "https:",
      accessKey: env.MINIO_ACCESS_KEY,
      secretKey: env.MINIO_SECRET_KEY,
    });
    this.bucket = env.MINIO_BUCKET;
  }

  async onModuleInit(): Promise<void> {
    const exists = await this.client.bucketExists(this.bucket).catch(() => false);
    if (!exists) await this.client.makeBucket(this.bucket);
  }

  /** Presigned PUT URL the browser uploads to directly. */
  presignedUpload(objectKey: string, expirySeconds = 600): Promise<string> {
    return this.client.presignedPutObject(this.bucket, objectKey, expirySeconds);
  }

  /** Presigned GET URL for displaying/downloading a stored object. */
  presignedDownload(objectKey: string, expirySeconds = 3600): Promise<string> {
    return this.client.presignedGetObject(this.bucket, objectKey, expirySeconds);
  }
}
