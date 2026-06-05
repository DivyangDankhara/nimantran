import { Inject, Injectable } from "@nestjs/common";
import { and, asc, eq, schema, type Card as CardRow, type Database } from "@nimantran/db";
import type { Card } from "@nimantran/manifest";
import { DATABASE } from "../../database/database.module";

/**
 * Drizzle access for the editor (templates + cards). A project has one template owning an
 * ordered set of cards — one per uploaded page (docs/engineering/05).
 */
@Injectable()
export class EditorRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  /** All of a project's cards, ordered by page position. */
  listCardsByProject(projectId: string): Promise<CardRow[]> {
    return this.db
      .select({ card: schema.cards })
      .from(schema.cards)
      .innerJoin(schema.templates, eq(schema.cards.templateId, schema.templates.id))
      .where(eq(schema.templates.projectId, projectId))
      .orderBy(asc(schema.cards.position))
      .then((rows) => rows.map((r) => r.card));
  }

  /** A single card, only if it belongs to the given project (ownership-scoped). */
  async findCardOwned(projectId: string, cardId: string): Promise<CardRow | null> {
    const rows = await this.db
      .select({ card: schema.cards })
      .from(schema.cards)
      .innerJoin(schema.templates, eq(schema.cards.templateId, schema.templates.id))
      .where(and(eq(schema.cards.id, cardId), eq(schema.templates.projectId, projectId)))
      .limit(1);
    return rows[0]?.card ?? null;
  }

  async ensureTemplate(projectId: string): Promise<string> {
    const existing = await this.db
      .select({ id: schema.templates.id })
      .from(schema.templates)
      .where(eq(schema.templates.projectId, projectId))
      .limit(1);
    if (existing[0]) return existing[0].id;

    const inserted = await this.db
      .insert(schema.templates)
      .values({ projectId, name: "Template" })
      .returning({ id: schema.templates.id });
    const row = inserted[0];
    if (!row) throw new Error("template insert returned no rows");
    return row.id;
  }

  async deleteCardsByTemplate(templateId: string): Promise<void> {
    await this.db.delete(schema.cards).where(eq(schema.cards.templateId, templateId));
  }

  async insertCard(templateId: string, manifest: Card, position: number): Promise<CardRow> {
    const rows = await this.db
      .insert(schema.cards)
      .values({
        id: manifest.id,
        templateId,
        name: manifest.name,
        position,
        backgroundKey: manifest.backgroundKey,
        manifest,
      })
      .returning();
    const row = rows[0];
    if (!row) throw new Error("card insert returned no rows");
    return row;
  }

  async updateCard(cardId: string, manifest: Card): Promise<CardRow | null> {
    const rows = await this.db
      .update(schema.cards)
      .set({
        name: manifest.name,
        backgroundKey: manifest.backgroundKey,
        manifest,
        updatedAt: new Date(),
      })
      .where(eq(schema.cards.id, cardId))
      .returning();
    return rows[0] ?? null;
  }
}
