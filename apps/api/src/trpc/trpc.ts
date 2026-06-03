import { initTRPC, TRPCError } from "@trpc/server";
import type { Context } from "./context";

/**
 * tRPC root builders. We mount @trpc/server directly on Nest's Express instance
 * (see docs/engineering/04) rather than a wrapper library, so Nest and tRPC both
 * stay on their latest majors.
 */
const t = initTRPC.context<Context>().create();

export const router = t.router;

/** No auth required. */
export const publicProcedure = t.procedure;

/** Requires a session — guest (anonymous) OR signed-in. Narrows `userId` to a string. */
export const guestProcedure = t.procedure.use(({ ctx, next }) => {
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
