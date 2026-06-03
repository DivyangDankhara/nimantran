import { initTRPC } from "@trpc/server";
import type { Context } from "./context";

/**
 * tRPC root builders. We mount @trpc/server directly on Nest's Express instance
 * (see docs/engineering/04) rather than a wrapper library, so Nest and tRPC both
 * stay on their latest majors.
 */
const t = initTRPC.context<Context>().create();

export const router = t.router;

/** Base procedures. `guestProcedure` / `protectedProcedure` arrive with auth (next step). */
export const publicProcedure = t.procedure;
