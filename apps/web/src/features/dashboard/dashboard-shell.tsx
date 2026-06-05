"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { AccountBar } from "@/features/auth/account-bar";

/** App shell for signed-in/guest pages: a sticky branded top bar + a centered content area. */
export function DashboardShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-cream-50">
      <header className="sticky top-0 z-30 border-b border-cream-300 bg-cream-50/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
          <Link href="/" className="font-serif text-lg font-semibold text-maroon-900">
            <span className="text-gold-500">✦</span> Nimantran
          </Link>
          <AccountBar />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
    </div>
  );
}
