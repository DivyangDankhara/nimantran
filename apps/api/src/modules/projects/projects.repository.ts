import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  desc,
  eq,
  inArray,
  schema,
  sql,
  type Batch,
  type Database,
  type NewProject,
  type Project,
} from "@nimantran/db";
import { DATABASE } from "../../database/database.module";

export interface ProjectOverviewRow {
  project: Project;
  guestCount: number;
  pageCount: number;
  thumbnailKey: string | null;
  lastBatch: Pick<Batch, "id" | "status" | "totalCount" | "createdAt"> | null;
}

/** All Drizzle access for projects lives here, always scoped by owner (docs/engineering/05). */
@Injectable()
export class ProjectsRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  listByOwner(userId: string): Promise<Project[]> {
    return this.db
      .select()
      .from(schema.projects)
      .where(eq(schema.projects.userId, userId))
      .orderBy(desc(schema.projects.createdAt));
  }

  async findOwned(userId: string, id: string): Promise<Project | null> {
    const rows = await this.db
      .select()
      .from(schema.projects)
      .where(and(eq(schema.projects.id, id), eq(schema.projects.userId, userId)))
      .limit(1);
    return rows[0] ?? null;
  }

  async create(values: NewProject): Promise<Project> {
    const rows = await this.db.insert(schema.projects).values(values).returning();
    const row = rows[0];
    if (!row) throw new Error("insert returned no rows");
    return row;
  }

  async renameOwned(userId: string, id: string, name: string): Promise<Project | null> {
    const rows = await this.db
      .update(schema.projects)
      .set({ name, updatedAt: new Date() })
      .where(and(eq(schema.projects.id, id), eq(schema.projects.userId, userId)))
      .returning();
    return rows[0] ?? null;
  }

  async deleteOwned(userId: string, id: string): Promise<boolean> {
    const rows = await this.db
      .delete(schema.projects)
      .where(and(eq(schema.projects.id, id), eq(schema.projects.userId, userId)))
      .returning({ id: schema.projects.id });
    return rows.length > 0;
  }

  /** Projects enriched with dashboard stats (counts, first-page thumbnail key, last batch). */
  async overview(userId: string): Promise<ProjectOverviewRow[]> {
    const projects = await this.listByOwner(userId);
    if (projects.length === 0) return [];
    const ids = projects.map((p) => p.id);

    const guestRows = await this.db
      .select({ projectId: schema.guests.projectId, n: sql<number>`count(*)::int` })
      .from(schema.guests)
      .where(inArray(schema.guests.projectId, ids))
      .groupBy(schema.guests.projectId);
    const guestCount = new Map(guestRows.map((r) => [r.projectId, r.n]));

    const pageRows = await this.db
      .select({ projectId: schema.templates.projectId, n: sql<number>`count(*)::int` })
      .from(schema.cards)
      .innerJoin(schema.templates, eq(schema.cards.templateId, schema.templates.id))
      .where(inArray(schema.templates.projectId, ids))
      .groupBy(schema.templates.projectId);
    const pageCount = new Map(pageRows.map((r) => [r.projectId, r.n]));

    const firstCards = await this.db
      .select({ projectId: schema.templates.projectId, backgroundKey: schema.cards.backgroundKey })
      .from(schema.cards)
      .innerJoin(schema.templates, eq(schema.cards.templateId, schema.templates.id))
      .where(and(inArray(schema.templates.projectId, ids), eq(schema.cards.position, 0)));
    const thumbnailKey = new Map(firstCards.map((r) => [r.projectId, r.backgroundKey]));

    const batchRows = await this.db
      .select({
        id: schema.batches.id,
        projectId: schema.batches.projectId,
        status: schema.batches.status,
        totalCount: schema.batches.totalCount,
        createdAt: schema.batches.createdAt,
      })
      .from(schema.batches)
      .where(inArray(schema.batches.projectId, ids))
      .orderBy(desc(schema.batches.createdAt));
    const lastBatch = new Map<string, ProjectOverviewRow["lastBatch"]>();
    for (const b of batchRows) {
      if (!lastBatch.has(b.projectId)) {
        lastBatch.set(b.projectId, {
          id: b.id,
          status: b.status,
          totalCount: b.totalCount,
          createdAt: b.createdAt,
        });
      }
    }

    return projects.map((project) => ({
      project,
      guestCount: guestCount.get(project.id) ?? 0,
      pageCount: pageCount.get(project.id) ?? 0,
      thumbnailKey: thumbnailKey.get(project.id) ?? null,
      lastBatch: lastBatch.get(project.id) ?? null,
    }));
  }

  async getGuestColumns(projectId: string): Promise<string[]> {
    const rows = await this.db
      .select({ columns: schema.projects.guestColumns })
      .from(schema.projects)
      .where(eq(schema.projects.id, projectId))
      .limit(1);
    return rows[0]?.columns ?? [];
  }

  async setGuestColumns(projectId: string, columns: string[]): Promise<string[]> {
    const rows = await this.db
      .update(schema.projects)
      .set({ guestColumns: columns, updatedAt: new Date() })
      .where(eq(schema.projects.id, projectId))
      .returning({ columns: schema.projects.guestColumns });
    return rows[0]?.columns ?? [];
  }
}
