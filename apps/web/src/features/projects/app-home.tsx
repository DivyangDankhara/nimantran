"use client";

import Link from "next/link";
import { AccountBar } from "@/features/auth/account-bar";
import { ProjectDashboard } from "@/features/projects/project-dashboard";
import { ProjectWorkspace } from "@/features/projects/project-workspace";
import { useSession } from "@/lib/auth-client";

/**
 * The dashboard. Signed-in users get their saved project history; guests go straight into a single
 * local working project that never leaves the browser (docs/engineering/03 — server-side gating).
 */
export function AppHome() {
  const { data: session, isPending } = useSession();
  const signedIn = Boolean(session?.user);

  return (
    <main className="mx-auto max-w-5xl space-y-8 p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/" className="text-sm text-maroon-700 hover:underline">
            ← Back to home
          </Link>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-maroon-900">Your workspace</h1>
          <p className="mt-1 text-stone-600">
            Design your invitation, add your guests, and preview every card.
          </p>
        </div>
        <div className="pt-1">
          <AccountBar />
        </div>
      </div>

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
            this browser — nothing is saved to our servers.{" "}
            <Link href="/signin" className="font-medium text-maroon-800 hover:underline">
              Sign in
            </Link>{" "}
            to save your work and keep your history.
          </div>
          <ProjectWorkspace projectId="local" />
        </section>
      )}
    </main>
  );
}
