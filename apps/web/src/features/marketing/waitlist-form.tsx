"use client";

import { useState } from "react";

/**
 * Early-access email capture. UI-only for now (no backend) — wiring it to a real
 * waitlist endpoint is a follow-up. Shows a friendly success state on submit.
 */
export function WaitlistForm({ id }: { id?: string }) {
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);

  if (done) {
    return (
      <p
        className="inline-flex items-center gap-2 rounded-full bg-maroon-50 px-5 py-3 text-sm font-medium text-maroon-800 ring-1 ring-maroon-200"
        role="status"
      >
        <span aria-hidden>✓</span> You&apos;re on the list — we&apos;ll send a note at launch.
      </p>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (email.includes("@")) setDone(true);
      }}
      className="flex w-full max-w-md flex-col gap-3 sm:flex-row"
    >
      <label htmlFor={id ?? "waitlist-email"} className="sr-only">
        Email address
      </label>
      <input
        id={id ?? "waitlist-email"}
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@email.com"
        className="w-full rounded-full border border-gold-300/60 bg-white/95 px-5 py-3 text-stone-800 shadow-sm outline-none transition placeholder:text-stone-400 focus:border-gold-400 focus:ring-2 focus:ring-gold-400/40"
      />
      <button
        type="submit"
        className="shrink-0 rounded-full bg-gold-400 px-6 py-3 font-semibold text-maroon-950 shadow-lg shadow-maroon-950/20 transition hover:bg-gold-300 focus:outline-none focus:ring-2 focus:ring-gold-300 focus:ring-offset-2 focus:ring-offset-maroon-900"
      >
        Join early access
      </button>
    </form>
  );
}
