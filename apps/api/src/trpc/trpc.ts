import { initTRPC, TRPCError } from "@trpc/server";
import { ForbiddenError, NotFoundError, ValidationError } from "../common/errors";
import type { Context } from "./context";

/**
 * tRPC root builders. We mount @trpc/server directly on Nest's Express instance
 * (see docs/engineering/04) rather than a wrapper library, so Nest and tRPC both
 * stay on their latest majors.
 */
const t = initTRPC.context<Context>().create();

export const router = t.router;

/** Maps thrown domain errors → tRPC codes, in ONE place (docs/engineering/04). */
const errorMapper = t.middleware(async ({ next }) => {
  const result = await next();
  if (!result.ok) {
    const cause = result.error.cause;
    if (cause instanceof NotFoundError) {
      throw new TRPCError({ code: "NOT_FOUND", message: cause.message, cause });
    }
    if (cause instanceof ForbiddenError) {
      throw new TRPCError({ code: "FORBIDDEN", message: cause.message, cause });
    }
    if (cause instanceof ValidationError) {
      throw new TRPCError({ code: "BAD_REQUEST", message: cause.message, cause });
    }
  }
  return result;
});

/** No auth required. */
export const publicProcedure = t.procedure.use(errorMapper);

/** Requires a session — guest (anonymous) OR signed-in. Narrows `userId` to a string. */
export const guestProcedure = publicProcedure.use(({ ctx, next }) => {
  if (!ctx.userId) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "A session is required." });
  }
  return next({ ctx: { ...ctx, userId: ctx.userId } });
});

/** Requires a signed-in (non-anonymous) user. */
export const protectedProcedure = guestProcedure.use(({ ctx, next }) => {
  if (ctx.isAnonymous) {
    throw new TRPCError({ code: "FORBIDDEN", message: "Sign in to continue." });
  }
  return next();
});
