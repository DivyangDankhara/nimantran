"use client";

import { createAuthClient } from "better-auth/react";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

/**
 * Better Auth client. Points at the API origin; the client appends /api/auth and sends credentials.
 * No anonymous sessions — guests work entirely locally and only get a server session on sign-in
 * (docs/engineering/03).
 */
export const authClient = createAuthClient({ baseURL: apiUrl });

export const { signIn, signUp, signOut, useSession } = authClient;
