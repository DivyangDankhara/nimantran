import { describe, expect, it } from "vitest";
import { enqueueEphemeralInputSchema } from "./ephemeral.schema";

/** A token as the web app makes it (`crypto.randomUUID()`). */
const UUID = "3f2b9c1e-7d4a-4e8b-9a6c-2d1f0e5b7c3a";

const valid = (token: string) => ({
  token,
  cards: [
    {
      manifest: {
        id: "card-1",
        name: "Main invite",
        backgroundKey: `ephemeral/${token}/bg-0`,
        size: { width: 127, height: 178 },
        fields: [],
      },
    },
  ],
  guests: [{ fieldValues: { Name: "Asha" } }],
});

describe("enqueueEphemeralInputSchema", () => {
  it("accepts the UUID tokens the web app generates", () => {
    const parsed = enqueueEphemeralInputSchema.parse(valid(UUID));
    expect(parsed.guests[0]?.language).toBe("en");
  });

  it.each(["short", "../projects", "a/b/c/d/e/f", "token.with.dots", "x".repeat(101)])(
    "rejects the token %j, which could not safely be part of a storage key",
    (token) => {
      expect(enqueueEphemeralInputSchema.safeParse(valid(token)).success).toBe(false);
    },
  );

  it("limits a generation to 50 cards and 500 guests", () => {
    const base = valid(UUID);
    const cards = Array.from({ length: 51 }, () => base.cards[0]);
    const guests = Array.from({ length: 501 }, () => base.guests[0]);
    expect(enqueueEphemeralInputSchema.safeParse({ ...base, cards }).success).toBe(false);
    expect(enqueueEphemeralInputSchema.safeParse({ ...base, guests }).success).toBe(false);
  });
});
