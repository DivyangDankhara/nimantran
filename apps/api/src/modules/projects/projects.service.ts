import { Injectable } from "@nestjs/common";
import type { CreateProjectInput, ProjectDto } from "@nimantran/contracts";
import type { Project } from "@nimantran/db";
import { ProjectsRepository } from "./projects.repository";

/** Business logic for projects. Maps DB rows → wire DTOs; routers stay thin (docs/engineering/04). */
@Injectable()
export class ProjectsService {
  constructor(private readonly repo: ProjectsRepository) {}

  async list(): Promise<ProjectDto[]> {
    const rows = await this.repo.list();
    return rows.map(toDto);
  }

  async create(input: CreateProjectInput): Promise<ProjectDto> {
    const row = await this.repo.create({ name: input.name, iccProfile: input.iccProfile });
    return toDto(row);
  }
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
