"use client";

import Link from "next/link";
import { useState } from "react";
import { signOut, useSession } from "@/lib/auth-client";

/** Compact account widget for the dashboard header: sign-out when signed in, sign-in link for guests. */
export function AccountBar() {
  const { data: session, isPending } = useSession();
  const [busy, setBusy] = useState(false);

  if (isPending) return null;

  if (session?.user) {
    return (
      <div className="flex items-center gap-3 text-sm">
        <span className="text-stone-600">
          Signed in as{" "}
          <strong className="text-maroon-900">{session.user.email ?? session.user.name}</strong>
        </span>
        <button
          onClick={() => {
            setBusy(true);
            void signOut().finally(() => setBusy(false));
          }}
          disabled={busy}
          className="rounded-lg border border-cream-300 px-3 py-1.5 font-medium text-maroon-800 hover:bg-cream-100 disabled:opacity-50"
        >
          Sign out
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="text-stone-500">Working locally</span>
      <Link
        href="/signin"
        className="rounded-lg bg-maroon-800 px-3 py-1.5 font-medium text-cream-50 hover:bg-maroon-700"
      >
        Sign in to save
      </Link>
    </div>
  );
}
