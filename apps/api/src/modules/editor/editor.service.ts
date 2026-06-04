import { randomUUID } from "node:crypto";
import { Injectable } from "@nestjs/common";
import { cardSchema, type Card } from "@nimantran/manifest";
import { NotFoundError } from "../../common/errors";
import { ProjectsService } from "../projects/projects.service";
import { StorageService } from "../storage/storage.service";
import { EditorRepository } from "./editor.repository";
import type { CardDto, EditorStateDto } from "./editor.schema";

/** A sensible default physical card width (5") — height follows the uploaded image's aspect. */
const DEFAULT_CARD_WIDTH_MM = 127;

/**
 * Orchestrates the template editor. Ownership is enforced by delegating to ProjectsService
 * (a project the caller doesn't own reads as not-found). The manifest is validated against
 * the canonical card schema before it is stored (docs/engineering/04/05).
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
    const card = await this.repo.findCardByProject(projectId);
    return { projectId, card: card ? await this.toDto(card.manifest) : null };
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

  async setBackground(
    userId: string,
    projectId: string,
    input: { objectKey: string; naturalWidth: number; naturalHeight: number },
  ): Promise<CardDto> {
    await this.assertOwned(userId, projectId);
    const templateId = await this.repo.ensureTemplate(projectId);
    const existing = await this.repo.findCardByProject(projectId);

    const width = DEFAULT_CARD_WIDTH_MM;
    const height = Math.round(width * (input.naturalHeight / input.naturalWidth) * 100) / 100;

    const manifest: Card = cardSchema.parse(
      existing
        ? { ...existing.manifest, backgroundKey: input.objectKey, size: { width, height } }
        : {
            id: randomUUID(),
            name: "Main invitation",
            backgroundKey: input.objectKey,
            size: { width, height },
            bleedMm: 3,
            fields: [],
          },
    );

    const card = existing
      ? await this.repo.updateCard(existing.id, manifest)
      : await this.repo.insertCard(templateId, manifest);
    if (!card) throw new Error("failed to persist card");
    return this.toDto(card.manifest);
  }

  async saveManifest(
    userId: string,
    projectId: string,
    input: { cardId: string; manifest: Card },
  ): Promise<CardDto> {
    await this.assertOwned(userId, projectId);
    const existing = await this.repo.findCardByProject(projectId);
    if (!existing || existing.id !== input.cardId) throw new NotFoundError("Card not found");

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
