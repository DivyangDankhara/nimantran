/**
 * Typed domain errors. Services throw these; they are mapped to tRPC codes in ONE place
 * (the error-mapper middleware in trpc.ts) — never construct TRPCError in services.
 * See docs/engineering/04.
 */
export class NotFoundError extends Error {
  constructor(message = "Not found") {
    super(message);
    this.name = "NotFoundError";
  }
}

export class ForbiddenError extends Error {
  constructor(message = "Forbidden") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export class ValidationError extends Error {
  constructor(message = "Invalid request") {
    super(message);
    this.name = "ValidationError";
  }
}
