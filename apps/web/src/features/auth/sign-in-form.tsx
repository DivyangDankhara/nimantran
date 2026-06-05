"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { migrateLocalToAccount } from "@/lib/data/migrate";
import { signIn, signUp, useSession } from "@/lib/auth-client";

/** Reads an error message from a Better Auth call result (loosely typed across methods). */
function authErrorMessage(res: unknown): string | null {
  if (typeof res === "object" && res !== null && "error" in res) {
    const err = (res as { error: { message?: string } | null }).error;
    return err ? (err.message ?? "Something went wrong") : null;
  }
  return null;
}

/**
 * Email sign-in / sign-up. On success it migrates any local guest draft into the account
 * (docs/engineering/03 — Phase B) and redirects to the dashboard.
 */
export function SignInForm({ redirectTo = "/app" }: { redirectTo?: string }) {
  const { data: session, isPending } = useSession();
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Already signed in → straight to the app.
  useEffect(() => {
    if (!isPending && session?.user) router.replace(redirectTo);
  }, [isPending, session, router, redirectTo]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setStatus(null);
    const action =
      mode === "signin"
        ? () => signIn.email({ email, password })
        : () => signUp.email({ email, password, name: email });
    const message = authErrorMessage(await action());
    if (message) {
      setError(message);
      setBusy(false);
      return;
    }
    try {
      setStatus("Saving your draft…");
      await migrateLocalToAccount();
    } catch {
      // Non-fatal: signed in fine, draft migration can be retried; continue to the app.
    }
    router.replace(redirectTo);
  }

  return (
    <div className="w-full max-w-sm rounded-2xl border border-cream-300 bg-white p-7 shadow-sm">
      <h1 className="font-serif text-2xl font-semibold text-maroon-900">
        {mode === "signin" ? "Welcome back" : "Create your account"}
      </h1>
      <p className="mt-1 text-sm text-stone-600">
        {mode === "signin"
          ? "Sign in to your saved invitations."
          : "Sign up to save your work and generate print-ready PDFs."}
      </p>

      <form className="mt-5 space-y-3" onSubmit={(e) => void submit(e)}>
        <input
          className="block w-full rounded-lg border border-cream-300 px-3 py-2 text-sm outline-none focus:border-gold-400 focus:ring-2 focus:ring-gold-400/30"
          placeholder="Email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          className="block w-full rounded-lg border border-cream-300 px-3 py-2 text-sm outline-none focus:border-gold-400 focus:ring-2 focus:ring-gold-400/30"
          placeholder="Password"
          type="password"
          autoComplete={mode === "signin" ? "current-password" : "new-password"}
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-lg bg-maroon-800 px-4 py-2.5 text-sm font-semibold text-cream-50 transition hover:bg-maroon-700 disabled:opacity-50"
        >
          {busy ? (status ?? "Please wait…") : mode === "signin" ? "Sign in" : "Sign up"}
        </button>
      </form>

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

      <p className="mt-5 text-sm text-stone-600">
        {mode === "signin" ? "New here?" : "Already have an account?"}{" "}
        <button
          type="button"
          onClick={() => {
            setMode(mode === "signin" ? "signup" : "signin");
            setError(null);
          }}
          className="font-medium text-maroon-800 underline-offset-4 hover:underline"
        >
          {mode === "signin" ? "Create an account" : "Sign in"}
        </button>
      </p>
    </div>
  );
}
