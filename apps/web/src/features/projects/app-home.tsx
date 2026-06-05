"use client";

import Link from "next/link";
import { AuthPanel } from "@/features/auth/auth-panel";
import { ProjectDashboard } from "@/features/projects/project-dashboard";
import { ProjectWorkspace } from "@/features/projects/project-workspace";
import { useSession } from "@/lib/auth-client";

/**
 * Workspace entry. Signed-in users get their saved project history; guests go straight into a single
 * local working project that never leaves the browser (docs/engineering/03 — server-side gating).
 */
export function AppHome() {
  const { data: session, isPending } = useSession();
  const signedIn = Boolean(session?.user);

  return (
    <main className="mx-auto max-w-5xl space-y-8 p-8">
      <Link href="/" className="text-sm text-maroon-700 hover:underline">
        ← Back to home
      </Link>
      <header>
        <h1 className="font-serif text-3xl font-semibold text-maroon-900">Your workspace</h1>
        <p className="mt-1 text-stone-600">
          Design your invitation, add your guests, and preview every card.
        </p>
      </header>

      <section className="rounded-2xl border border-cream-300 bg-white p-5 shadow-sm">
        <h2 className="text-xs font-medium uppercase tracking-widest text-stone-500">Account</h2>
        <div className="mt-3">
          <AuthPanel />
        </div>
      </section>

      {isPending ? (
        <p className="text-stone-500">Loading…</p>
      ) : signedIn ? (
        <section>
          <h2 className="font-serif text-xl font-semibold text-maroon-900">Projects</h2>
          <div className="mt-4">
            <ProjectDashboard />
          </div>
        </section>
      ) : (
        <section className="space-y-4">
          <div className="rounded-xl border border-gold-300 bg-cream-50 px-4 py-3 text-sm text-stone-700">
            <strong className="text-maroon-900">Working locally.</strong> Everything here stays in
            this browser — nothing is saved to our servers. Sign in above to save your work and
            generate print-ready PDFs.
          </div>
          <ProjectWorkspace projectId="local" />
        </section>
      )}
    </main>
  );
}
