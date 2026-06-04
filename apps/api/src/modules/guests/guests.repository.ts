import { Inject, Injectable } from "@nestjs/common";
import { and, asc, eq, schema, type Database, type Guest, type NewGuest } from "@nimantran/db";
import { DATABASE } from "../../database/database.module";

/** Drizzle access for guests, always scoped by project (docs/engineering/05). */
@Injectable()
export class GuestsRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  listByProject(projectId: string): Promise<Guest[]> {
    return this.db
      .select()
      .from(schema.guests)
      .where(eq(schema.guests.projectId, projectId))
      .orderBy(asc(schema.guests.createdAt));
  }

  async findOwned(projectId: string, guestId: string): Promise<Guest | null> {
    const rows = await this.db
      .select()
      .from(schema.guests)
      .where(and(eq(schema.guests.id, guestId), eq(schema.guests.projectId, projectId)))
      .limit(1);
    return rows[0] ?? null;
  }

  async insertMany(values: NewGuest[]): Promise<number> {
    if (values.length === 0) return 0;
    const inserted = await this.db
      .insert(schema.guests)
      .values(values)
      .returning({ id: schema.guests.id });
    return inserted.length;
  }

  async insertOne(values: NewGuest): Promise<Guest> {
    const rows = await this.db.insert(schema.guests).values(values).returning();
    const row = rows[0];
    if (!row) throw new Error("guest insert returned no rows");
    return row;
  }

  async updateOwned(
    projectId: string,
    guestId: string,
    values: Partial<NewGuest>,
  ): Promise<Guest | null> {
    const rows = await this.db
      .update(schema.guests)
      .set({ ...values, updatedAt: new Date() })
      .where(and(eq(schema.guests.id, guestId), eq(schema.guests.projectId, projectId)))
      .returning();
    return rows[0] ?? null;
  }

  async deleteOwned(projectId: string, guestId: string): Promise<boolean> {
    const rows = await this.db
      .delete(schema.guests)
      .where(and(eq(schema.guests.id, guestId), eq(schema.guests.projectId, projectId)))
      .returning({ id: schema.guests.id });
    return rows.length > 0;
  }
}
