/**
 * tRPC context types. Kept free of Express/Better-Auth types so the inferred AppRouter
 * stays portably nameable for the client (declaration emit). The session is resolved in
 * `createContext` (main.ts) and reduced to these plain fields. See docs/engineering/04.
 */

/** The caller's identity, resolved from the Better Auth session cookie. */
export interface SessionUser {
  id: string;
  email: string | null;
  isAnonymous: boolean;
}

export interface Context {
  userId: string | null;
  isAnonymous: boolean;
  user: SessionUser | null;
}
