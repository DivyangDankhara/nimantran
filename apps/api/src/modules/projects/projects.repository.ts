import { Inject, Injectable } from "@nestjs/common";
import { and, desc, eq, schema, type Database, type NewProject, type Project } from "@nimantran/db";
import { DATABASE } from "../../database/database.module";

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
