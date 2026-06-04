"use client";

import { useEffect, useState } from "react";

/**
 * The hero centerpiece: a single invitation card whose contents morph through
 * Gujarati → Hindi → English, in proper Indic serif fonts. Shows off the product's
 * core differentiator (correct multi-language shaping) as a live, beautiful example.
 */
const INVITES = [
  {
    lang: "gu",
    font: "font-gujarati",
    label: "ગુજરાતી",
    greeting: "સ્નેહ–નિમંત્રણ",
    guest: "શ્રી મહેતા પરિવાર",
    functions: "મહેંદી · સંગીત · લગ્ન · સ્વાગત",
  },
  {
    lang: "hi",
    font: "font-devanagari",
    label: "हिन्दी",
    greeting: "सादर निमंत्रण",
    guest: "श्री शर्मा परिवार",
    functions: "मेहंदी · संगीत · विवाह · स्वागत",
  },
  {
    lang: "en",
    font: "font-serif",
    label: "English",
    greeting: "You are invited",
    guest: "The Mehta Family",
    functions: "Mehndi · Sangeet · Wedding · Reception",
  },
] as const;

export function RotatingInvite() {
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const id = setInterval(() => {
      setVisible(false);
      const swap = setTimeout(() => {
        setIndex((prev) => (prev + 1) % INVITES.length);
        setVisible(true);
      }, 360);
      return () => clearTimeout(swap);
    }, 2900);
    return () => clearInterval(id);
  }, []);

  const inv = INVITES[index] ?? INVITES[0];

  return (
    <div className="relative rounded-[1.75rem] border border-gold-300/60 bg-gradient-to-b from-cream-50 to-cream-100 p-2 shadow-2xl shadow-maroon-950/30">
      {/* inner ornamental frame */}
      <div className="relative overflow-hidden rounded-[1.4rem] border border-gold-400/50 bg-[radial-gradient(120%_120%_at_50%_0%,#ffffff_0%,#fbf6ec_60%,#f6ecd6_100%)] px-9 py-12 text-center">
        <CornerMandala className="absolute -left-6 -top-6 h-24 w-24 text-gold-400/40" />
        <CornerMandala className="absolute -bottom-6 -right-6 h-24 w-24 rotate-180 text-gold-400/40" />

        <p className="text-[0.7rem] uppercase tracking-[0.35em] text-gold-600">
          Together with their families
        </p>

        <div
          className={`mt-7 transition-all duration-500 ease-out ${
            visible ? "translate-y-0 opacity-100" : "translate-y-1.5 opacity-0"
          }`}
        >
          <p lang={inv.lang} className={`${inv.font} text-4xl font-semibold text-maroon-900`}>
            {inv.greeting}
          </p>

          <div className="mx-auto my-5 flex items-center justify-center gap-3 text-gold-500">
            <span className="h-px w-12 bg-gold-400/70" />
            <Diya className="h-4 w-4" />
            <span className="h-px w-12 bg-gold-400/70" />
          </div>

          <p className="text-xs text-stone-500">request the pleasure of the company of</p>
          <p lang={inv.lang} className={`${inv.font} mt-2 text-2xl text-maroon-800`}>
            {inv.guest}
          </p>
          <p lang={inv.lang} className={`${inv.font} mt-6 text-sm tracking-wide text-stone-500`}>
            {inv.functions}
          </p>
        </div>

        {/* language indicator */}
        <div className="mt-8 flex items-center justify-center gap-2">
          {INVITES.map((item, i) => (
            <span
              key={item.lang}
              aria-hidden
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i === index ? "w-6 bg-maroon-700" : "w-1.5 bg-maroon-300"
              }`}
            />
          ))}
          <span className="ml-2 text-xs font-medium text-stone-500">{inv.label}</span>
        </div>
      </div>
    </div>
  );
}

function CornerMandala({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 100 100"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      className={className}
    >
      <circle cx="50" cy="50" r="14" />
      <circle cx="50" cy="50" r="26" />
      <circle cx="50" cy="50" r="38" />
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i * Math.PI) / 6;
        return (
          <line
            key={i}
            x1={50 + 14 * Math.cos(a)}
            y1={50 + 14 * Math.sin(a)}
            x2={50 + 38 * Math.cos(a)}
            y2={50 + 38 * Math.sin(a)}
          />
        );
      })}
    </svg>
  );
}

function Diya({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M12 2c.6 1.8.3 3-.8 4.2C13 6.6 14 7.8 14 9a2 2 0 1 1-4 0c0-.7.3-1.3.7-1.8C9 8 8.5 9.3 9 10.6 6 10 3 11 3 13.5 3 16 7 18 12 18s9-2 9-4.5C21 11 18 10 15 10.6c.8-2-.6-4.2-3-8.6Z" />
    </svg>
  );
}
