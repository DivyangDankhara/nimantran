"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { migrateLocalToAccount } from "@/lib/data/migrate";
import { signIn, signOut, signUp, useSession } from "@/lib/auth-client";

/** Reads an error message from a Better Auth call result (loosely typed across methods). */
function authErrorMessage(res: unknown): string | null {
  if (typeof res === "object" && res !== null && "error" in res) {
    const err = (res as { error: { message?: string } | null }).error;
    return err ? (err.message ?? "Something went wrong") : null;
  }
  return null;
}

/** Minimal auth UI: email sign-up / sign-in. Not signing in = working locally (docs/engineering/03). */
export function AuthPanel() {
  const { data: session, isPending } = useSession();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  /** Sign in/up, then migrate any local guest draft into the new account. */
  async function authenticate(action: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    setStatus(null);
    const message = authErrorMessage(await action());
    if (message) {
      setError(message);
      setBusy(false);
      return;
    }
    try {
      setStatus("Saving your draft…");
      const newProjectId = await migrateLocalToAccount();
      if (newProjectId) router.push(`/app/projects/${newProjectId}`);
    } catch (e) {
      setError(
        e instanceof Error
          ? `Signed in, but saving your draft failed: ${e.message}`
          : "Signed in, but saving your draft failed.",
      );
    } finally {
      setBusy(false);
      setStatus(null);
    }
  }

  async function doSignOut() {
    setBusy(true);
    setError(null);
    await signOut();
    setBusy(false);
  }

  if (isPending) return <p className="text-stone-500">Loading session…</p>;

  if (session?.user) {
    const u = session.user;
    return (
      <div className="rounded-lg border border-cream-300 p-4">
        <p className="text-stone-700">
          Signed in as <strong className="text-maroon-900">{u.email ?? u.name}</strong>.
        </p>
        <button
          className="mt-2 rounded-lg bg-stone-800 px-3 py-1.5 text-sm text-white disabled:opacity-50"
          disabled={busy}
          onClick={() => void doSignOut()}
        >
          Sign out
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-lg border border-cream-300 p-4">
      <p className="text-sm text-stone-600">
        Sign in to save your work to your account and generate print-ready PDFs.
      </p>

      <form
        className="space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          void authenticate(() => signIn.email({ email, password }));
        }}
      >
        <input
          className="block w-full rounded-lg border border-cream-300 px-3 py-2 text-sm outline-none focus:border-gold-400 focus:ring-2 focus:ring-gold-400/30"
          placeholder="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          className="block w-full rounded-lg border border-cream-300 px-3 py-2 text-sm outline-none focus:border-gold-400 focus:ring-2 focus:ring-gold-400/30"
          type="password"
          placeholder="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <div className="flex items-center gap-2">
          <button
            className="rounded-lg bg-maroon-800 px-4 py-2 text-sm font-medium text-cream-50 hover:bg-maroon-700 disabled:opacity-50"
            disabled={busy}
            type="submit"
          >
            Sign in
          </button>
          <button
            className="rounded-lg border border-cream-300 px-4 py-2 text-sm font-medium text-maroon-800 hover:bg-cream-100 disabled:opacity-50"
            disabled={busy}
            type="button"
            onClick={() => void authenticate(() => signUp.email({ email, password, name: email }))}
          >
            Sign up
          </button>
          {status && <span className="text-xs text-stone-400">{status}</span>}
        </div>
      </form>

      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
