import { Inject, Injectable } from "@nestjs/common";
import { desc } from "drizzle-orm";
import { schema, type Database, type NewProject, type Project } from "@nimantran/db";
import { DATABASE } from "../../database/database.module";

/** All Drizzle access for projects lives here (docs/engineering/05). */
@Injectable()
export class ProjectsRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  list(): Promise<Project[]> {
    return this.db.select().from(schema.projects).orderBy(desc(schema.projects.createdAt));
  }

  async create(values: NewProject): Promise<Project> {
    const rows = await this.db.insert(schema.projects).values(values).returning();
    const row = rows[0];
    if (!row) throw new Error("insert returned no rows");
    return row;
  }
}
