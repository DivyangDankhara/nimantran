import { AuthPanel } from "@/features/auth/auth-panel";
import { ProjectList } from "@/features/projects/project-list";

export default function HomePage() {
  return (
    <main className="mx-auto max-w-2xl space-y-6 p-8">
      <h1 className="text-2xl font-semibold">Nimantran</h1>

      <section>
        <h2 className="text-lg font-medium">Session</h2>
        <AuthPanel />
      </section>

      <section>
        <h2 className="text-lg font-medium">Projects</h2>
        <p className="text-sm text-gray-600">
          Creating a project requires a session (guest or signed-in).
        </p>
        <ProjectList />
      </section>
    </main>
  );
}
