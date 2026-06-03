import { ProjectList } from "@/features/projects/project-list";

export default function HomePage() {
  return (
    <main className="mx-auto max-w-2xl p-8">
      <h1 className="text-2xl font-semibold">Nimantran</h1>
      <p className="mt-2 text-gray-600">Projects (live from the API via tRPC):</p>
      <ProjectList />
    </main>
  );
}
