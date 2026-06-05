import {
  and,
  asc,
  eq,
  schema,
  sql,
  type Card as CardRow,
  type Guest,
  type RenderJob,
} from "@nimantran/db";
import { BUCKET, db } from "./clients";

/** All of a project's cards (template pages), ordered by page position. */
export async function loadCards(projectId: string): Promise<CardRow[]> {
  const rows = await db
    .select({ card: schema.cards })
    .from(schema.cards)
    .innerJoin(schema.templates, eq(schema.cards.templateId, schema.templates.id))
    .where(eq(schema.templates.projectId, projectId))
    .orderBy(asc(schema.cards.position));
  return rows.map((r) => r.card);
}

export async function loadGuest(guestId: string): Promise<Guest | null> {
  const rows = await db.select().from(schema.guests).where(eq(schema.guests.id, guestId)).limit(1);
  return rows[0] ?? null;
}

export async function getRenderJob(idempotencyKey: string): Promise<RenderJob | null> {
  const rows = await db
    .select()
    .from(schema.renderJobs)
    .where(eq(schema.renderJobs.idempotencyKey, idempotencyKey))
    .limit(1);
  return rows[0] ?? null;
}

export async function markRenderJob(
  idempotencyKey: string,
  status: "rendered" | "failed",
  failureReason?: string,
): Promise<void> {
  await db
    .update(schema.renderJobs)
    .set({ status, failureReason: failureReason ?? null, updatedAt: new Date() })
    .where(eq(schema.renderJobs.idempotencyKey, idempotencyKey));
}

/** Recompute batch counts from render_jobs (the source of truth) — race-free + idempotent. */
export async function recomputeBatchCounts(
  batchId: string,
): Promise<{ total: number; rendered: number; failed: number }> {
  const rows = await db
    .select({
      total: sql<number>`count(*)::int`,
      rendered: sql<number>`(count(*) filter (where ${schema.renderJobs.status} = 'rendered'))::int`,
      failed: sql<number>`(count(*) filter (where ${schema.renderJobs.status} = 'failed'))::int`,
    })
    .from(schema.renderJobs)
    .where(eq(schema.renderJobs.batchId, batchId));
  const counts = rows[0] ?? { total: 0, rendered: 0, failed: 0 };
  await db
    .update(schema.batches)
    .set({ renderedCount: counts.rendered, failedCount: counts.failed, updatedAt: new Date() })
    .where(eq(schema.batches.id, batchId));
  return counts;
}

export async function setBatchStatus(
  batchId: string,
  status: "running" | "completed" | "failed",
): Promise<void> {
  await db
    .update(schema.batches)
    .set({ status, updatedAt: new Date() })
    .where(eq(schema.batches.id, batchId));
}

export async function recordGeneratedFile(v: {
  projectId: string;
  batchId: string;
  renderJobId?: string | null;
  kind: "pdf" | "zip";
  objectKey: string;
  contentType: string;
  byteSize?: number;
}): Promise<void> {
  await db.insert(schema.generatedFiles).values({
    projectId: v.projectId,
    batchId: v.batchId,
    renderJobId: v.renderJobId ?? null,
    kind: v.kind,
    bucket: BUCKET,
    objectKey: v.objectKey,
    contentType: v.contentType,
    byteSize: v.byteSize ?? null,
  });
}

export async function getRenderedPdfKeys(batchId: string): Promise<string[]> {
  const rows = await db
    .select({ key: schema.generatedFiles.objectKey })
    .from(schema.generatedFiles)
    .where(and(eq(schema.generatedFiles.batchId, batchId), eq(schema.generatedFiles.kind, "pdf")));
  return rows.map((r) => r.key);
}
