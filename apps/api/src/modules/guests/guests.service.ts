import { Injectable } from "@nestjs/common";
import type { GuestDto, GuestInput, ImportGuestsInput } from "@nimantran/contracts";
import type { Guest } from "@nimantran/db";
import { NotFoundError } from "../../common/errors";
import { ProjectsService } from "../projects/projects.service";
import { GuestsRepository } from "./guests.repository";

/** Guests for a project. Ownership is enforced via ProjectsService (docs/engineering/04). */
@Injectable()
export class GuestsService {
  constructor(
    private readonly repo: GuestsRepository,
    private readonly projects: ProjectsService,
  ) {}

  private async assertOwned(userId: string, projectId: string): Promise<void> {
    await this.projects.byId(userId, projectId); // throws NotFoundError if not owned
  }

  async list(userId: string, projectId: string): Promise<GuestDto[]> {
    await this.assertOwned(userId, projectId);
    return (await this.repo.listByProject(projectId)).map(toDto);
  }

  async import(
    userId: string,
    projectId: string,
    guests: ImportGuestsInput["guests"],
  ): Promise<{ imported: number }> {
    await this.assertOwned(userId, projectId);
    const imported = await this.repo.insertMany(
      guests.map((g) => ({ projectId, fieldValues: g.fieldValues, language: g.language })),
    );
    return { imported };
  }

  async upsert(userId: string, projectId: string, guest: GuestInput): Promise<GuestDto> {
    await this.assertOwned(userId, projectId);
    const values = {
      fieldValues: guest.fieldValues,
      language: guest.language,
      gender: guest.gender ?? null,
      maritalStatus: guest.maritalStatus ?? null,
      title: guest.title ?? null,
    };

    if (guest.id) {
      const updated = await this.repo.updateOwned(projectId, guest.id, values);
      if (!updated) throw new NotFoundError("Guest not found");
      return toDto(updated);
    }
    const created = await this.repo.insertOne({ projectId, ...values });
    return toDto(created);
  }

  async delete(userId: string, projectId: string, guestId: string): Promise<{ id: string }> {
    await this.assertOwned(userId, projectId);
    const deleted = await this.repo.deleteOwned(projectId, guestId);
    if (!deleted) throw new NotFoundError("Guest not found");
    return { id: guestId };
  }
}

function toDto(g: Guest): GuestDto {
  return {
    id: g.id,
    fieldValues: g.fieldValues,
    language: g.language,
    gender: g.gender,
    maritalStatus: g.maritalStatus,
    title: g.title,
  };
}
