"use client";

import { useState } from "react";
import { signIn, signOut, signUp, useSession } from "@/lib/auth-client";

/** Reads an error message from a Better Auth call result (loosely typed across methods). */
function authErrorMessage(res: unknown): string | null {
  if (typeof res === "object" && res !== null && "error" in res) {
    const err = (res as { error: { message?: string } | null }).error;
    return err ? (err.message ?? "Something went wrong") : null;
  }
  return null;
}

/** Minimal auth UI: continue as guest (anonymous), or email sign-up / sign-in (docs/engineering/03). */
export function AuthPanel() {
  const { data: session, isPending } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    const message = authErrorMessage(await action());
    if (message) setError(message);
    setBusy(false);
  }

  if (isPending) return <p className="text-gray-500">Loading session…</p>;

  if (session?.user) {
    const u = session.user;
    const label = u.isAnonymous ? "Guest (anonymous)" : (u.email ?? u.name);
    return (
      <div className="rounded border p-4">
        <p>
          Signed in as <strong>{label}</strong>.
        </p>
        <button
          className="mt-2 rounded bg-gray-800 px-3 py-1 text-white disabled:opacity-50"
          disabled={busy}
          onClick={() => void run(() => signOut())}
        >
          Sign out
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded border p-4">
      <button
        className="rounded bg-emerald-600 px-3 py-1 text-white disabled:opacity-50"
        disabled={busy}
        onClick={() => void run(() => signIn.anonymous())}
      >
        Continue as guest
      </button>

      <form
        className="space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          void run(() => signIn.email({ email, password }));
        }}
      >
        <input
          className="block w-full rounded border px-2 py-1"
          placeholder="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          className="block w-full rounded border px-2 py-1"
          type="password"
          placeholder="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <div className="flex gap-2">
          <button
            className="rounded bg-blue-600 px-3 py-1 text-white disabled:opacity-50"
            disabled={busy}
            type="submit"
          >
            Sign in
          </button>
          <button
            className="rounded bg-blue-500 px-3 py-1 text-white disabled:opacity-50"
            disabled={busy}
            type="button"
            onClick={() => void run(() => signUp.email({ email, password, name: email }))}
          >
            Sign up
          </button>
        </div>
      </form>

      {error && <p className="text-red-600">{error}</p>}
    </div>
  );
}
