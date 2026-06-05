import { Injectable } from "@nestjs/common";
import type {
  GuestDto,
  GuestInput,
  GuestsListResult,
  ImportGuestsInput,
} from "@nimantran/contracts";
import type { Guest } from "@nimantran/db";
import { NotFoundError } from "../../common/errors";
import { ProjectsService, cleanColumns } from "../projects/projects.service";
import { GuestsRepository } from "./guests.repository";

/**
 * Guests for a project — a standalone spreadsheet (free-form columns + rows), independent of the
 * card's bound fields. Ownership is enforced via ProjectsService (docs/engineering/04).
 */
@Injectable()
export class GuestsService {
  constructor(
    private readonly repo: GuestsRepository,
    private readonly projects: ProjectsService,
  ) {}

  private async assertOwned(userId: string, projectId: string): Promise<void> {
    await this.projects.byId(userId, projectId); // throws NotFoundError if not owned
  }

  async list(userId: string, projectId: string): Promise<GuestsListResult> {
    const stored = await this.projects.getGuestColumns(userId, projectId); // ownership + columns
    const rows = await this.repo.listByProject(projectId);
    // Fall back to the union of keys for projects created before columns were stored.
    const columns = stored.length > 0 ? stored : cleanColumns(unionKeys(rows));
    return { columns, guests: rows.map(toDto) };
  }

  async setColumns(
    userId: string,
    projectId: string,
    columns: string[],
  ): Promise<{ columns: string[] }> {
    return { columns: await this.projects.setGuestColumns(userId, projectId, columns) };
  }

  async import(
    userId: string,
    projectId: string,
    columns: ImportGuestsInput["columns"],
    guests: ImportGuestsInput["guests"],
  ): Promise<{ imported: number; columns: string[] }> {
    const existing = await this.projects.getGuestColumns(userId, projectId); // ownership
    const merged = await this.projects.setGuestColumns(userId, projectId, [
      ...existing,
      ...columns,
    ]);
    const imported = await this.repo.insertMany(
      guests.map((g) => ({ projectId, fieldValues: g.fieldValues, language: g.language })),
    );
    return { imported, columns: merged };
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

/** Every distinct field key present across the given guests, first-seen order. */
function unionKeys(rows: Guest[]): string[] {
  const keys: string[] = [];
  const seen = new Set<string>();
  for (const r of rows) {
    for (const k of Object.keys(r.fieldValues)) {
      if (!seen.has(k)) {
        seen.add(k);
        keys.push(k);
      }
    }
  }
  return keys;
}
