import { describe, expect, it } from "vitest";
import {
  createProjectInputSchema,
  guestInputSchema,
  importGuestsInputSchema,
  paginationInputSchema,
  QUEUE,
  renderGuestJobSchema,
  setGuestColumnsInputSchema,
} from "./index";

describe("guestInputSchema", () => {
  it("fills in defaults for a new guest", () => {
    expect(guestInputSchema.parse({})).toEqual({ fieldValues: {}, language: "en" });
  });

  it("accepts only the supported languages", () => {
    expect(guestInputSchema.safeParse({ language: "gu" }).success).toBe(true);
    expect(guestInputSchema.safeParse({ language: "fr" }).success).toBe(false);
  });

  it("rejects unknown properties", () => {
    expect(guestInputSchema.safeParse({ phone: "+91 98765 43210" }).success).toBe(false);
  });
});

describe("importGuestsInputSchema", () => {
  const guest = { fieldValues: { Name: "Asha" } };

  it("defaults columns and each guest's language", () => {
    const parsed = importGuestsInputSchema.parse({ projectId: "p1", guests: [guest] });
    expect(parsed.columns).toEqual([]);
    expect(parsed.guests[0]?.language).toBe("en");
  });

  it("caps an import at 5000 guests", () => {
    const at = (n: number) => ({ projectId: "p1", guests: Array.from({ length: n }, () => guest) });
    expect(importGuestsInputSchema.safeParse(at(5000)).success).toBe(true);
    expect(importGuestsInputSchema.safeParse(at(5001)).success).toBe(false);
  });
});

describe("setGuestColumnsInputSchema", () => {
  it("caps the spreadsheet at 100 columns", () => {
    const cols = (n: number) => Array.from({ length: n }, (_, i) => `Column ${String(i + 1)}`);
    expect(
      setGuestColumnsInputSchema.safeParse({ projectId: "p1", columns: cols(100) }).success,
    ).toBe(true);
    expect(
      setGuestColumnsInputSchema.safeParse({ projectId: "p1", columns: cols(101) }).success,
    ).toBe(false);
  });
});

describe("createProjectInputSchema", () => {
  it("defaults the ICC profile to FOGRA39", () => {
    expect(createProjectInputSchema.parse({ name: "Wedding" }).iccProfile).toBe("FOGRA39");
  });

  it("requires a name of 1 to 200 characters", () => {
    expect(createProjectInputSchema.safeParse({ name: "" }).success).toBe(false);
    expect(createProjectInputSchema.safeParse({ name: "x".repeat(200) }).success).toBe(true);
    expect(createProjectInputSchema.safeParse({ name: "x".repeat(201) }).success).toBe(false);
  });
});

describe("paginationInputSchema", () => {
  it("defaults the page size to 20 and bounds it to 1..100", () => {
    expect(paginationInputSchema.parse({}).limit).toBe(20);
    expect(paginationInputSchema.safeParse({ limit: 0 }).success).toBe(false);
    expect(paginationInputSchema.safeParse({ limit: 101 }).success).toBe(false);
  });
});

describe("job payloads", () => {
  it("uses a distinct queue name for each job type", () => {
    const names = Object.values(QUEUE);
    expect(new Set(names).size).toBe(names.length);
  });

  it("rejects render jobs with missing or extra properties", () => {
    const job = { batchId: "b1", projectId: "p1", guestId: "g1", idempotencyKey: "b1:g1" };
    expect(renderGuestJobSchema.safeParse(job).success).toBe(true);
    expect(renderGuestJobSchema.safeParse({ ...job, guestId: "" }).success).toBe(false);
    expect(renderGuestJobSchema.safeParse({ ...job, priority: 1 }).success).toBe(false);
  });
});
