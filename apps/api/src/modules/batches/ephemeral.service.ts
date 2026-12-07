import { randomUUID } from "node:crypto";
import { Inject, Injectable } from "@nestjs/common";
import { QUEUE, type EnqueueEphemeralInput, type EphemeralBatchDto } from "@nimantran/contracts";
import { Queue } from "bullmq";
import type { Redis } from "ioredis";
import { NotFoundError, ValidationError } from "../../common/errors";
import { EPHEMERAL_QUEUE, REDIS } from "../queue/queue.module";
import { StorageService } from "../storage/storage.service";

const TTL_SECONDS = 60 * 60 * 2; // ephemeral data lives at most 2h

/**
 * Guest (ephemeral) generation — no DB rows. Backgrounds are uploaded to a temp `ephemeral/{token}/`
 * prefix; the worker renders from the job payload and tracks progress in a Redis hash that auto-
 * expires. A worker sweep removes the temp objects (docs/engineering/06, PRODUCT_SCOPE).
 */
@Injectable()
export class EphemeralService {
  constructor(
    private readonly storage: StorageService,
    @Inject(EPHEMERAL_QUEUE) private readonly queue: Queue,
    @Inject(REDIS) private readonly redis: Redis,
  ) {}

  async uploadUrl(input: {
    key: string;
    contentType: string;
  }): Promise<{ uploadUrl: string; objectKey: string }> {
    if (!input.key.startsWith("ephemeral/") || input.key.includes("..")) {
      throw new ValidationError("Invalid upload key.");
    }
    const uploadUrl = await this.storage.presignedUpload(input.key);
    return { uploadUrl, objectKey: input.key };
  }

  async enqueue(input: EnqueueEphemeralInput): Promise<{ batchId: string }> {
    // The worker loads each background straight from storage, so only accept objects this guest
    // uploaded for this generation (under `ephemeral/{token}/`), never another key in the bucket.
    const prefix = `ephemeral/${input.token}/`;
    for (const { manifest } of input.cards) {
      if (!manifest.backgroundKey.startsWith(prefix) || manifest.backgroundKey.includes("..")) {
        throw new ValidationError("Card backgrounds must be uploaded for this generation.");
      }
    }

    const batchId = randomUUID();
    const redisKey = `ephemeral:${batchId}`;
    await this.redis.hset(redisKey, {
      status: "running",
      total: input.guests.length,
      rendered: 0,
      failed: 0,
      token: input.token,
    });
    await this.redis.expire(redisKey, TTL_SECONDS);
    await this.queue.add(
      QUEUE.renderEphemeral,
      { batchId, token: input.token, cards: input.cards, guests: input.guests },
      { jobId: batchId, removeOnComplete: true, removeOnFail: 50 },
    );
    return { batchId };
  }

  async status(batchId: string): Promise<EphemeralBatchDto> {
    const data = await this.redis.hgetall(`ephemeral:${batchId}`);
    if (!data.status) throw new NotFoundError("Generation not found or expired.");

    const downloadUrl = data.zipKey ? await this.storage.presignedDownload(data.zipKey) : null;
    const names: string[] = data.files ? (JSON.parse(data.files) as string[]) : [];
    const files = await Promise.all(
      names.map(async (name) => ({
        name,
        url: await this.storage.presignedDownload(`ephemeral/${data.token}/${name}`),
      })),
    );

    return {
      batchId,
      status: data.status as EphemeralBatchDto["status"],
      total: Number(data.total ?? "0"),
      rendered: Number(data.rendered ?? "0"),
      failed: Number(data.failed ?? "0"),
      downloadUrl,
      files,
    };
  }
}
