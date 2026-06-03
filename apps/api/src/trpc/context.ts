import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";

/**
 * Per-request tRPC context. Auth identity (userId / guestSessionId) is added in the
 * next step; gating then reads it here (docs/engineering/04).
 */
export interface Context {
  req: CreateExpressContextOptions["req"];
  res: CreateExpressContextOptions["res"];
}

export function createContext(opts: CreateExpressContextOptions): Context {
  return { req: opts.req, res: opts.res };
}
