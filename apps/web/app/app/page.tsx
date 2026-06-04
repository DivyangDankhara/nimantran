import Link from "next/link";
import { AuthPanel } from "@/features/auth/auth-panel";
import { ProjectList } from "@/features/projects/project-list";

export default function AppPage() {
  return (
    <main className="mx-auto max-w-2xl space-y-6 p-8">
      <Link href="/" className="text-sm text-maroon-700 hover:underline">
        ← Back to home
      </Link>
      <h1 className="font-serif text-3xl font-semibold text-maroon-900">Your workspace</h1>

      <section>
        <h2 className="text-lg font-medium text-stone-800">Session</h2>
        <AuthPanel />
      </section>

      <section>
        <h2 className="text-lg font-medium text-stone-800">Projects</h2>
        <p className="text-sm text-stone-600">
          Creating a project requires a session (guest or signed-in).
        </p>
        <ProjectList />
      </section>
    </main>
  );
}
