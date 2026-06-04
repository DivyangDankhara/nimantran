import Link from "next/link";
import { AuthPanel } from "@/features/auth/auth-panel";
import { ProjectDashboard } from "@/features/projects/project-dashboard";

export default function AppPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-8 p-8">
      <Link href="/" className="text-sm text-maroon-700 hover:underline">
        ← Back to home
      </Link>
      <header>
        <h1 className="font-serif text-3xl font-semibold text-maroon-900">Your workspace</h1>
        <p className="mt-1 text-stone-600">Create and manage your invitation projects.</p>
      </header>

      <section className="rounded-2xl border border-cream-300 bg-white p-5 shadow-sm">
        <h2 className="text-xs font-medium uppercase tracking-widest text-stone-500">Session</h2>
        <div className="mt-3">
          <AuthPanel />
        </div>
      </section>

      <section>
        <h2 className="font-serif text-xl font-semibold text-maroon-900">Projects</h2>
        <div className="mt-4">
          <ProjectDashboard />
        </div>
      </section>
    </main>
  );
}
