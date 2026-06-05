"use client";

import { useEffect, type ReactNode } from "react";

/** Lightweight centered modal with a backdrop; closes on Escape or backdrop click. */
export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-maroon-950/40 backdrop-blur-sm"
      />
      <div className="relative w-full max-w-md rounded-2xl border border-cream-300 bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-lg font-semibold text-maroon-900">{title}</h3>
          <button
            onClick={onClose}
            aria-label="Close"
            className="text-stone-400 transition hover:text-stone-600"
          >
            ✕
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}
