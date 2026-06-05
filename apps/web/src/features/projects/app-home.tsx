"use client";

import Link from "next/link";
import { DashboardOverview } from "@/features/dashboard/dashboard-overview";
import { DashboardShell } from "@/features/dashboard/dashboard-shell";
import { ProjectWorkspace } from "@/features/projects/project-workspace";
import { useSession } from "@/lib/auth-client";

/**
 * The dashboard. Signed-in users get their saved project history (overview grid); guests go straight
 * into a single local working project that never leaves the browser (docs/engineering/03).
 */
export function AppHome() {
  const { data: session, isPending } = useSession();
  const signedIn = Boolean(session?.user);

  return (
    <DashboardShell>
      {isPending ? (
        <p className="text-stone-500">Loading…</p>
      ) : signedIn ? (
        <DashboardOverview />
      ) : (
        <div className="space-y-6">
          <div>
            <h1 className="font-serif text-3xl font-semibold text-maroon-900">
              Design your invitation
            </h1>
            <p className="mt-1 text-stone-600">
              You&apos;re working locally — nothing is saved to our servers.{" "}
              <Link href="/signin" className="font-medium text-maroon-800 hover:underline">
                Sign in
              </Link>{" "}
              to save your work and keep your history.
            </p>
          </div>
          <ProjectWorkspace projectId="local" />
        </div>
      )}
    </DashboardShell>
  );
}
