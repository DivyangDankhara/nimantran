import { Injectable } from "@nestjs/common";
import type { CreateProjectInput, ProjectDto } from "@nimantran/contracts";
import type { Project } from "@nimantran/db";
import { NotFoundError } from "../../common/errors";
import { ProjectsRepository } from "./projects.repository";

/**
 * Business logic for projects. Every operation is scoped to the owning user; a project
 * belonging to someone else is indistinguishable from "not found". Maps rows → DTOs;
 * routers stay thin (docs/engineering/04).
 */
@Injectable()
export class ProjectsService {
  constructor(private readonly repo: ProjectsRepository) {}

  async list(userId: string): Promise<ProjectDto[]> {
    const rows = await this.repo.listByOwner(userId);
    return rows.map(toDto);
  }

  async byId(userId: string, id: string): Promise<ProjectDto> {
    const row = await this.repo.findOwned(userId, id);
    if (!row) throw new NotFoundError("Project not found");
    return toDto(row);
  }

  async create(
    userId: string,
    input: CreateProjectInput,
    isPersistent: boolean,
  ): Promise<ProjectDto> {
    const row = await this.repo.create({
      userId,
      name: input.name,
      iccProfile: input.iccProfile,
      isPersistent,
    });
    return toDto(row);
  }

  async rename(userId: string, id: string, name: string): Promise<ProjectDto> {
    const row = await this.repo.renameOwned(userId, id, name);
    if (!row) throw new NotFoundError("Project not found");
    return toDto(row);
  }

  async delete(userId: string, id: string): Promise<{ id: string }> {
    const deleted = await this.repo.deleteOwned(userId, id);
    if (!deleted) throw new NotFoundError("Project not found");
    return { id };
  }

  /** Guest-spreadsheet columns, ownership-checked. */
  async getGuestColumns(userId: string, id: string): Promise<string[]> {
    await this.byId(userId, id); // ownership
    return this.repo.getGuestColumns(id);
  }

  async setGuestColumns(userId: string, id: string, columns: string[]): Promise<string[]> {
    await this.byId(userId, id); // ownership
    return this.repo.setGuestColumns(id, cleanColumns(columns));
  }
}

/** Trim, drop blanks, and de-duplicate while preserving order. */
export function cleanColumns(columns: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const c of columns) {
    const trimmed = c.trim();
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed);
      out.push(trimmed);
    }
  }
  return out;
}

function toDto(p: Project): ProjectDto {
  return {
    id: p.id,
    name: p.name,
    iccProfile: p.iccProfile,
    isPersistent: p.isPersistent,
    createdAt: p.createdAt.toISOString(),
  };
}
