import type { EnqueueEphemeralInput } from "@nimantran/contracts";
import type { Queue } from "bullmq";
import type { Redis } from "ioredis";
import { describe, expect, it, vi } from "vitest";
import { ValidationError } from "../../common/errors";
import type { StorageService } from "../storage/storage.service";
import { EphemeralService } from "./ephemeral.service";

const TOKEN = "3f2b9c1e-7d4a-4e8b-9a6c-2d1f0e5b7c3a";

function setup() {
  const queue = { add: vi.fn().mockResolvedValue(undefined) };
  const redis = {
    hset: vi.fn().mockResolvedValue(1),
    expire: vi.fn().mockResolvedValue(1),
    hgetall: vi.fn(),
  };
  const storage = {
    presignedUpload: vi.fn().mockResolvedValue("https://upload.example/signed"),
    presignedDownload: vi.fn(),
  };
  const service = new EphemeralService(
    storage as unknown as StorageService,
    queue as unknown as Queue,
    redis as unknown as Redis,
  );
  return { service, queue, redis, storage };
}

function input(backgroundKey: string): EnqueueEphemeralInput {
  return {
    token: TOKEN,
    cards: [
      {
        manifest: {
          id: "card-1",
          name: "Main invite",
          backgroundKey,
          size: { width: 127, height: 178 },
          bleedMm: 3,
          fields: [],
        },
      },
    ],
    guests: [{ fieldValues: { Name: "Asha" }, language: "gu" }],
  };
}

describe("EphemeralService.enqueue", () => {
  it("queues a render for backgrounds uploaded under the guest's token", async () => {
    const { service, queue, redis } = setup();
    const { batchId } = await service.enqueue(input(`ephemeral/${TOKEN}/bg-0`));

    expect(batchId).toMatch(/^[0-9a-f-]{36}$/);
    expect(redis.hset).toHaveBeenCalledWith(
      `ephemeral:${batchId}`,
      expect.objectContaining({ total: 1, token: TOKEN }),
    );
    expect(queue.add).toHaveBeenCalledOnce();
  });

  it.each([
    ["another project's background", "projects/p1/backgrounds/0b9e2f"],
    ["another guest's upload", "ephemeral/someone-elses-token/bg-0"],
    ["a path that climbs out of the prefix", `ephemeral/${TOKEN}/../other-token/bg-0`],
  ])("rejects %s without queueing anything", async (_label, key) => {
    const { service, queue, redis } = setup();

    await expect(service.enqueue(input(key))).rejects.toBeInstanceOf(ValidationError);
    expect(redis.hset).not.toHaveBeenCalled();
    expect(queue.add).not.toHaveBeenCalled();
  });
});

describe("EphemeralService.uploadUrl", () => {
  it("signs uploads under ephemeral/ only", async () => {
    const { service, storage } = setup();

    await expect(
      service.uploadUrl({ key: `ephemeral/${TOKEN}/bg-0`, contentType: "image/png" }),
    ).resolves.toEqual({
      uploadUrl: "https://upload.example/signed",
      objectKey: `ephemeral/${TOKEN}/bg-0`,
    });
    await expect(
      service.uploadUrl({ key: "projects/p1/backgrounds/x", contentType: "image/png" }),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(storage.presignedUpload).toHaveBeenCalledOnce();
  });
});
