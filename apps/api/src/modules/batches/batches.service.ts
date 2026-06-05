import { Inject, Injectable } from "@nestjs/common";
import { QUEUE, type BatchDto } from "@nimantran/contracts";
import type { Batch } from "@nimantran/db";
import { Queue } from "bullmq";
import { NotFoundError, ValidationError } from "../../common/errors";
import { GuestsService } from "../guests/guests.service";
import { ProjectsService } from "../projects/projects.service";
import { RENDER_QUEUE } from "../queue/queue.module";
import { StorageService } from "../storage/storage.service";
import { BatchesRepository } from "./batches.repository";

/**
 * Orchestrates generation runs. The API only enqueues and reports status — rendering happens
 * in the worker (docs/engineering/06). Ownership is enforced via ProjectsService.
 */
@Injectable()
export class BatchesService {
  constructor(
    private readonly repo: BatchesRepository,
    private readonly projects: ProjectsService,
    private readonly guests: GuestsService,
    private readonly storage: StorageService,
    @Inject(RENDER_QUEUE) private readonly renderQueue: Queue,
  ) {}

  async enqueue(userId: string, projectId: string): Promise<BatchDto> {
    await this.projects.byId(userId, projectId); // ownership
    const { guests } = await this.guests.list(userId, projectId);
    if (guests.length === 0) {
      throw new ValidationError("Add at least one guest before generating.");
    }

    const { batch, jobs } = await this.repo.createBatchWithJobs(
      projectId,
      guests.map((g) => g.id),
    );

    // One BullMQ job per guest; jobId = idempotency key so re-enqueues dedupe.
    await Promise.all(
      jobs.map((j) =>
        this.renderQueue.add(
          QUEUE.renderGuest,
          { batchId: batch.id, projectId, guestId: j.guestId, idempotencyKey: j.idempotencyKey },
          {
            jobId: j.idempotencyKey,
            attempts: 3,
            backoff: { type: "exponential", delay: 2000 },
            removeOnComplete: true,
            removeOnFail: 100,
          },
        ),
      ),
    );

    return this.toDto(batch);
  }

  async status(userId: string, batchId: string): Promise<BatchDto> {
    const batch = await this.repo.getBatch(batchId);
    if (!batch) throw new NotFoundError("Batch not found");
    await this.projects.byId(userId, batch.projectId);
    return this.toDto(batch);
  }

  async list(userId: string, projectId: string): Promise<BatchDto[]> {
    await this.projects.byId(userId, projectId);
    const batches = await this.repo.listByProject(projectId);
    return Promise.all(batches.map((b) => this.toDto(b)));
  }

  private async toDto(b: Batch): Promise<BatchDto> {
    let downloadUrl: string | null = null;
    if (b.status === "completed") {
      const zipKey = await this.repo.getZipKey(b.id);
      if (zipKey) downloadUrl = await this.storage.presignedDownload(zipKey);
    }
    return {
      id: b.id,
      status: b.status,
      totalCount: b.totalCount,
      renderedCount: b.renderedCount,
      failedCount: b.failedCount,
      createdAt: b.createdAt.toISOString(),
      downloadUrl,
    };
  }
}
