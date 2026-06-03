"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createTRPCClient, httpBatchLink } from "@trpc/client";
import { createTRPCContext } from "@trpc/tanstack-react-query";
import { useState, type ReactNode } from "react";
import type { AppRouter } from "@nimantran/api/trpc";

/** Typed tRPC + TanStack Query context (docs/engineering/03). All server data flows through this. */
export const { TRPCProvider, useTRPC } = createTRPCContext<AppRouter>();

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export function TRPCReactProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());
  const [trpcClient] = useState(() =>
    createTRPCClient<AppRouter>({
      links: [
        httpBatchLink({
          url: `${apiUrl}/trpc`,
          // Send the Better Auth session cookie cross-origin (web :3000 → api :3001).
          // Cast bridges the tRPC fetch-options type to DOM RequestInit (signal null vs undefined).
          fetch(url, options) {
            return fetch(url, { ...options, credentials: "include" } as RequestInit);
          },
        }),
      ],
    }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <TRPCProvider trpcClient={trpcClient} queryClient={queryClient}>
        {children}
      </TRPCProvider>
    </QueryClientProvider>
  );
}
