import { randomUUID } from "node:crypto";
import { Injectable } from "@nestjs/common";
import { cardSchema, type Card } from "@nimantran/manifest";
import { NotFoundError } from "../../common/errors";
import { ProjectsService } from "../projects/projects.service";
import { StorageService } from "../storage/storage.service";
import { EditorRepository } from "./editor.repository";
import type { CardDto, EditorStateDto } from "./editor.schema";

const round2 = (v: number) => Math.round(v * 100) / 100;

/**
 * Orchestrates the template editor. Ownership is enforced by delegating to ProjectsService
 * (a project the caller doesn't own reads as not-found). A template is an ordered set of cards
 * (one per uploaded page); the manifest is validated against the canonical card schema before it
 * is stored (docs/engineering/04/05).
 */
@Injectable()
export class EditorService {
  constructor(
    private readonly repo: EditorRepository,
    private readonly storage: StorageService,
    private readonly projects: ProjectsService,
  ) {}

  private async assertOwned(userId: string, projectId: string): Promise<void> {
    await this.projects.byId(userId, projectId); // throws NotFoundError if not owned
  }

  async load(userId: string, projectId: string): Promise<EditorStateDto> {
    await this.assertOwned(userId, projectId);
    const cards = await this.repo.listCardsByProject(projectId);
    return { projectId, cards: await Promise.all(cards.map((c) => this.toDto(c.manifest))) };
  }

  async createUploadUrl(
    userId: string,
    projectId: string,
  ): Promise<{ uploadUrl: string; objectKey: string }> {
    await this.assertOwned(userId, projectId);
    const objectKey = `projects/${projectId}/backgrounds/${randomUUID()}`;
    const uploadUrl = await this.storage.presignedUpload(objectKey);
    return { uploadUrl, objectKey };
  }

  /** Replace the template's cards with the uploaded pages (one card per page). */
  async setPages(
    userId: string,
    projectId: string,
    pages: { objectKey: string; widthMm: number; heightMm: number; name: string }[],
  ): Promise<EditorStateDto> {
    await this.assertOwned(userId, projectId);
    const templateId = await this.repo.ensureTemplate(projectId);
    await this.repo.deleteCardsByTemplate(templateId);

    const cards: CardDto[] = [];
    for (const [index, page] of pages.entries()) {
      const manifest: Card = cardSchema.parse({
        id: randomUUID(),
        name: page.name,
        backgroundKey: page.objectKey,
        size: { width: round2(page.widthMm), height: round2(page.heightMm) },
        bleedMm: 3,
        fields: [],
      });
      const row = await this.repo.insertCard(templateId, manifest, index);
      cards.push(await this.toDto(row.manifest));
    }
    return { projectId, cards };
  }

  async saveManifest(
    userId: string,
    projectId: string,
    input: { cardId: string; manifest: Card },
  ): Promise<CardDto> {
    await this.assertOwned(userId, projectId);
    const existing = await this.repo.findCardOwned(projectId, input.cardId);
    if (!existing) throw new NotFoundError("Card not found");

    const manifest: Card = cardSchema.parse({ ...input.manifest, id: existing.id });
    const card = await this.repo.updateCard(existing.id, manifest);
    if (!card) throw new NotFoundError("Card not found");
    return this.toDto(card.manifest);
  }

  private async toDto(manifest: Card): Promise<CardDto> {
    const backgroundUrl = manifest.backgroundKey
      ? await this.storage.presignedDownload(manifest.backgroundKey)
      : null;
    return { id: manifest.id, name: manifest.name, manifest, backgroundUrl };
  }
}
