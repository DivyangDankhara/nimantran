"use client";

import { anonymousClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

/** Better Auth client. Points at the API origin; the client appends /api/auth and sends credentials. */
export const authClient = createAuthClient({
  baseURL: apiUrl,
  plugins: [anonymousClient()],
});

export const { signIn, signUp, signOut, useSession } = authClient;
