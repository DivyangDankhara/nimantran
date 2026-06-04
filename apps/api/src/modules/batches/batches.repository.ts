import { Inject, Injectable } from "@nestjs/common";
import { and, desc, eq, schema, type Batch, type Database } from "@nimantran/db";
import { DATABASE } from "../../database/database.module";

/** Drizzle access for batches + their render jobs (docs/engineering/05/06). */
@Injectable()
export class BatchesRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  /** Create a batch and one pending render job per guest, transactionally. */
  async createBatchWithJobs(
    projectId: string,
    guestIds: string[],
  ): Promise<{ batch: Batch; jobs: { guestId: string; idempotencyKey: string }[] }> {
    return this.db.transaction(async (tx) => {
      const inserted = await tx
        .insert(schema.batches)
        .values({ projectId, status: "running", totalCount: guestIds.length })
        .returning();
      const batch = inserted[0];
      if (!batch) throw new Error("batch insert returned no rows");

      // NB: no ":" in the key — BullMQ reserves it in custom job IDs.
      const jobs = guestIds.map((guestId) => ({
        guestId,
        idempotencyKey: `${batch.id}__${guestId}`,
      }));
      if (jobs.length > 0) {
        await tx.insert(schema.renderJobs).values(
          jobs.map((j) => ({
            batchId: batch.id,
            guestId: j.guestId,
            status: "pending" as const,
            idempotencyKey: j.idempotencyKey,
          })),
        );
      }
      return { batch, jobs };
    });
  }

  async getBatch(batchId: string): Promise<Batch | null> {
    const rows = await this.db
      .select()
      .from(schema.batches)
      .where(eq(schema.batches.id, batchId))
      .limit(1);
    return rows[0] ?? null;
  }

  listByProject(projectId: string): Promise<Batch[]> {
    return this.db
      .select()
      .from(schema.batches)
      .where(eq(schema.batches.projectId, projectId))
      .orderBy(desc(schema.batches.createdAt));
  }

  async getZipKey(batchId: string): Promise<string | null> {
    const rows = await this.db
      .select({ objectKey: schema.generatedFiles.objectKey })
      .from(schema.generatedFiles)
      .where(and(eq(schema.generatedFiles.batchId, batchId), eq(schema.generatedFiles.kind, "zip")))
      .limit(1);
    return rows[0]?.objectKey ?? null;
  }
}
