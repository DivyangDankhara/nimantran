import { describe, expect, it } from "vitest";
import {
  cardSchema,
  fitPolicySchema,
  MANIFEST_VERSION,
  templateFieldSchema,
  templateManifestSchema,
} from "./manifest.schema";

const field = (overrides: Record<string, unknown> = {}) => ({
  id: "guest-name",
  key: "Name",
  box: { x: 10, y: 20, width: 80, height: 15 },
  fontFamily: "Noto Sans Gujarati",
  fontPt: 18,
  color: "#7a1f1f",
  fit: { mode: "shrink-to-fit", minFontPt: 10 },
  ...overrides,
});

const card = (overrides: Record<string, unknown> = {}) => ({
  id: "main",
  name: "Main invite",
  backgroundKey: "projects/p1/backgrounds/bg-1",
  size: { width: 127, height: 178 },
  fields: [field()],
  ...overrides,
});

describe("templateFieldSchema", () => {
  it("defaults text alignment to left", () => {
    expect(templateFieldSchema.parse(field()).align).toBe("left");
  });

  it("accepts only #rrggbb colours", () => {
    expect(templateFieldSchema.safeParse(field({ color: "#ABCDEF" })).success).toBe(true);
    for (const color of ["#abc", "7a1f1f", "#7a1f1fff", "red"]) {
      expect(templateFieldSchema.safeParse(field({ color })).success).toBe(false);
    }
  });

  it("rejects zero-size boxes and negative positions", () => {
    const zeroWidth = field({ box: { x: 0, y: 0, width: 0, height: 10 } });
    const negativeX = field({ box: { x: -1, y: 0, width: 10, height: 10 } });
    expect(templateFieldSchema.safeParse(zeroWidth).success).toBe(false);
    expect(templateFieldSchema.safeParse(negativeX).success).toBe(false);
  });

  it("rejects unknown properties", () => {
    expect(templateFieldSchema.safeParse(field({ rotation: 90 })).success).toBe(false);
  });
});

describe("fitPolicySchema", () => {
  it("accepts each supported mode", () => {
    for (const fit of [
      { mode: "shrink-to-fit", minFontPt: 8 },
      { mode: "wrap", maxLines: 2 },
      { mode: "clip" },
    ]) {
      expect(fitPolicySchema.safeParse(fit).success).toBe(true);
    }
  });

  it("rejects settings that cannot render", () => {
    for (const fit of [
      { mode: "shrink-to-fit", minFontPt: 0 },
      { mode: "wrap", maxLines: 0 },
      { mode: "wrap", maxLines: 1.5 },
      { mode: "stretch" },
    ]) {
      expect(fitPolicySchema.safeParse(fit).success).toBe(false);
    }
  });
});

describe("cardSchema", () => {
  it("defaults the bleed to 3 mm", () => {
    expect(cardSchema.parse(card()).bleedMm).toBe(3);
  });

  it("lets a field reach the outer edge of the bleed", () => {
    // 127 mm trim + 3 mm bleed on each side = 133 mm.
    const edge = card({ fields: [field({ box: { x: 33, y: 0, width: 100, height: 10 } })] });
    expect(cardSchema.safeParse(edge).success).toBe(true);
  });

  it("rejects a field that runs past the bleed, naming the field", () => {
    const tooWide = card({ fields: [field({ box: { x: 34, y: 0, width: 100, height: 10 } })] });
    const result = cardSchema.safeParse(tooWide);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toContain('"guest-name"');
  });

  it("checks the height as well as the width", () => {
    // 178 mm trim + 6 mm bleed = 184 mm.
    const tooTall = card({ fields: [field({ box: { x: 0, y: 100, width: 10, height: 85 } })] });
    expect(cardSchema.safeParse(tooTall).success).toBe(false);
  });

  it("uses a custom bleed when one is given", () => {
    const noBleed = card({
      bleedMm: 0,
      fields: [field({ box: { x: 120, y: 0, width: 10, height: 10 } })],
    });
    expect(cardSchema.safeParse(noBleed).success).toBe(false);
  });

  it("accepts a card with no fields yet", () => {
    expect(cardSchema.safeParse(card({ fields: [] })).success).toBe(true);
  });
});

describe("templateManifestSchema", () => {
  it("accepts a manifest with at least one card", () => {
    const manifest = { version: MANIFEST_VERSION, cards: [card()] };
    expect(templateManifestSchema.safeParse(manifest).success).toBe(true);
  });

  it("rejects an empty card list and unknown versions", () => {
    expect(templateManifestSchema.safeParse({ version: 1, cards: [] }).success).toBe(false);
    expect(templateManifestSchema.safeParse({ version: 2, cards: [card()] }).success).toBe(false);
  });
});
