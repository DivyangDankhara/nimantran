import Link from "next/link";
import type { ReactNode } from "react";
import { RotatingInvite } from "@/features/marketing/rotating-invite";
import { WaitlistForm } from "@/features/marketing/waitlist-form";

/* ------------------------------------------------------------------ *
 * Marketing landing page (server component). Premium festive aesthetic:
 * maroon + marigold-gold on cream, elegant serif display, restrained
 * Indian motifs, gentle animation. CTAs lead to the live app at /app.
 * Interactive islands: RotatingInvite (animated multilingual card) and
 * WaitlistForm (email capture). FAQ uses native <details> (no JS).
 * ------------------------------------------------------------------ */

const STEPS = [
  {
    n: "1",
    title: "Upload your design",
    body: "Bring your invitation as an image, and place bound fields — name, family, dates, venue — once.",
    icon: <UploadIcon />,
  },
  {
    n: "2",
    title: "Import your guest list",
    body: "Drop in a CSV or Excel sheet and map the columns. Add a language and which functions each guest gets.",
    icon: <ListIcon />,
  },
  {
    n: "3",
    title: "Generate & share",
    body: "Get one personalized, print-ready PDF per guest — download the set, or send each invite over WhatsApp.",
    icon: <SparkleIcon />,
  },
];

const FAQS = [
  {
    q: "Which languages are supported?",
    a: "Gujarati, Hindi, and English at launch — with correct shaping (conjuncts, matras) and beautiful embedded fonts, not screenshots. Each guest can get their own language, automatically.",
  },
  {
    q: "What files can I upload?",
    a: "Your invitation design as a flat image (JPG or PNG) and your guest list as CSV or Excel. You map spreadsheet columns to fields once; we handle the rest.",
  },
  {
    q: "Is the output really print-shop ready?",
    a: "Yes — true 300 DPI, CMYK colour through an ICC profile, with proper trim and bleed. Hand the PDF to your press and it just works.",
  },
  {
    q: "How does sending on WhatsApp work?",
    a: "Each guest gets a one-tap click-to-send link with their own personalized invite and a prefilled message — so you can forward all of them, at zero cost.",
  },
  {
    q: "How do guests get the right function cards?",
    a: "Your guest list drives it. Close family gets the full set — mehndi, sangeet, haldi, wedding, reception — while a colleague gets just the reception. No manual editing.",
  },
  {
    q: "What does it cost?",
    a: "We're in early access. Join the waitlist for launch pricing — and you can already try the early build for free, right now.",
  },
];

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <Hero />
      <TrustStrip />
      <Features />
      <HowItWorks />
      <Spotlight />
      <Faq />
      <FinalCta />
      <SiteFooter />
    </div>
  );
}

/* -------------------------------- header -------------------------------- */

function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-maroon-950/10 bg-maroon-950/85 text-cream-50 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link href="/" className="font-serif text-xl font-semibold tracking-wide">
          <span className="text-gold-300">✦</span> Nimantran
        </Link>
        <nav
          aria-label="Primary"
          className="hidden items-center gap-8 text-sm text-cream-100/80 md:flex"
        >
          <a href="#features" className="transition hover:text-gold-200">
            Features
          </a>
          <a href="#how" className="transition hover:text-gold-200">
            How it works
          </a>
          <a href="#faq" className="transition hover:text-gold-200">
            FAQ
          </a>
        </nav>
        <div className="flex items-center gap-3">
          <Link
            href="/signin"
            className="text-sm font-medium text-cream-100/90 transition hover:text-gold-200"
          >
            Sign in
          </Link>
          <Link
            href="/app"
            className="rounded-full bg-gold-400 px-4 py-2 text-sm font-semibold text-maroon-950 transition hover:bg-gold-300"
          >
            Guest mode →
          </Link>
        </div>
      </div>
    </header>
  );
}

/* --------------------------------- hero --------------------------------- */

function Hero() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-maroon-900 via-maroon-900 to-maroon-950 text-cream-50">
      {/* ambient glows + slow mandala */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -right-32 top-0 h-[28rem] w-[28rem] rounded-full bg-marigold-500/20 blur-3xl" />
        <div className="absolute -left-24 bottom-0 h-96 w-96 rounded-full bg-maroon-500/30 blur-3xl" />
        <HeroMandala className="absolute -right-24 -top-24 h-[34rem] w-[34rem] animate-spin-slow text-gold-300/10" />
      </div>

      <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-6 py-20 sm:py-28 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="animate-fade-up">
          <span className="inline-flex items-center gap-2 rounded-full border border-gold-300/30 bg-white/5 px-3 py-1 text-xs font-medium tracking-wide text-gold-200">
            ✦ Early access · India-first
          </span>
          <h1 className="mt-6 font-serif text-5xl font-semibold leading-[1.04] sm:text-6xl">
            One design.
            <span className="block text-gold-300">Hundreds of personalized invitations.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-cream-100/80">
            Upload your invitation and your guest list — Nimantran generates a separate,
            personalized, print-ready PDF for every guest. In their language, with only the
            functions they&apos;re invited to. No manual editing, no 200 copies by hand.
          </p>

          <div className="mt-8 space-y-5">
            <div className="flex flex-wrap gap-3">
              <Link
                href="/signin"
                className="rounded-full bg-gold-400 px-6 py-3 font-semibold text-maroon-950 transition hover:bg-gold-300"
              >
                Sign in
              </Link>
              <Link
                href="/app"
                className="rounded-full border border-gold-300/40 bg-white/5 px-6 py-3 font-semibold text-cream-50 transition hover:bg-white/10"
              >
                Continue as guest →
              </Link>
            </div>
            <div>
              <WaitlistForm />
              <p className="mt-3 text-sm text-cream-100/60">
                No spam — just one note when we open up.
              </p>
            </div>
          </div>
        </div>

        {/* animated invitation card with offset "stack" behind it */}
        <div className="relative mx-auto w-full max-w-sm animate-fade-in">
          <div
            aria-hidden
            className="absolute inset-x-6 -bottom-5 top-8 -z-10 rotate-[5deg] rounded-[1.75rem] border border-gold-300/20 bg-maroon-800/40"
          />
          <div
            aria-hidden
            className="absolute inset-x-3 -bottom-2 top-4 -z-10 rotate-[-3deg] rounded-[1.75rem] border border-gold-300/25 bg-maroon-700/40"
          />
          <RotatingInvite />
        </div>
      </div>
    </section>
  );
}

function TrustStrip() {
  return (
    <section className="border-y border-cream-300 bg-cream-100">
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-6 px-6 py-7 text-center sm:flex-row sm:justify-between sm:text-left">
        <p className="text-sm font-medium uppercase tracking-widest text-stone-500">
          Made for hosts, families &amp; print shops
        </p>
        <dl className="flex flex-wrap items-center justify-center gap-x-8 gap-y-2">
          <Stat value="200+" label="guests per batch" />
          <Stat value="3" label="languages" />
          <Stat value="300 DPI" label="CMYK + bleed" />
        </dl>
      </div>
    </section>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex items-baseline gap-2">
      <dt className="font-serif text-2xl font-semibold text-maroon-800">{value}</dt>
      <dd className="text-sm text-stone-600">{label}</dd>
    </div>
  );
}

/* ------------------------------- features ------------------------------- */

function Features() {
  return (
    <section id="features" className="mx-auto max-w-6xl scroll-mt-20 px-6 py-20 sm:py-24">
      <SectionHeading
        eyebrow="Why Nimantran"
        title="Everything a big Indian wedding actually needs"
        subtitle="Generic bulk tools choke on regional scripts, multi-card sets, and per-guest functions. Nimantran is built for exactly this."
      />

      <div className="mt-12 grid gap-5 lg:grid-cols-3">
        {/* Featured tile — language (the differentiator) */}
        <article className="group relative overflow-hidden rounded-3xl border border-maroon-800/20 bg-gradient-to-br from-maroon-900 to-maroon-950 p-8 text-cream-50 shadow-lg lg:col-span-2">
          <HeroMandala
            className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 text-gold-300/10"
            aria-hidden
          />
          <div className="relative">
            <Pill>The key differentiator</Pill>
            <h3 className="mt-4 font-serif text-3xl font-semibold">
              Speaks your guests&apos; language
            </h3>
            <p className="mt-3 max-w-lg text-cream-100/80">
              Flawless Gujarati, Hindi, and English — correct shaping and beautiful embedded fonts.
              Set a language per guest, and each invitation reads perfectly in theirs.
            </p>
            <div className="mt-6 flex flex-wrap gap-3 text-lg">
              <ScriptChip lang="gu" className="font-gujarati">
                સ્નેહ નિમંત્રણ
              </ScriptChip>
              <ScriptChip lang="hi" className="font-devanagari">
                सादर निमंत्रण
              </ScriptChip>
              <ScriptChip lang="en" className="font-serif">
                You&apos;re invited
              </ScriptChip>
            </div>
          </div>
        </article>

        <FeatureTile
          icon={<LayersIcon />}
          title="Design once, generate hundreds"
          body="Upload one design, import your list, and get a personalized PDF per guest in minutes."
        />
        <FeatureTile
          icon={<RouteIcon />}
          title="The right cards for the right guest"
          body="Conditional multi-function invites: family gets the full set; a colleague gets just the reception — driven automatically by your list."
        />
        <FeatureTile
          icon={<ChatIcon />}
          title="Share on WhatsApp instantly"
          body="One tap sends each guest their own personalized invite, with a prefilled message — free."
        />
        <FeatureTile
          icon={<PrintIcon />}
          title="Print-shop ready"
          body="True 300 DPI, CMYK, with bleed. Hand the file to your printer and it just works."
        />
      </div>
    </section>
  );
}

function FeatureTile({ icon, title, body }: { icon: ReactNode; title: string; body: string }) {
  return (
    <article className="rounded-3xl border border-cream-300 bg-white p-7 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-md">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-maroon-50 text-maroon-700">
        {icon}
      </div>
      <h3 className="mt-5 font-serif text-xl font-semibold text-maroon-900">{title}</h3>
      <p className="mt-2 leading-relaxed text-stone-600">{body}</p>
    </article>
  );
}

function ScriptChip({
  lang,
  className,
  children,
}: {
  lang: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      lang={lang}
      className={`rounded-2xl border border-gold-300/25 bg-black/15 px-4 py-2 text-gold-100 ${className ?? ""}`}
    >
      {children}
    </span>
  );
}

/* ----------------------------- how it works ----------------------------- */

function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-20 bg-cream-100 py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-6">
        <SectionHeading
          eyebrow="How it works"
          title="From one design to every guest, in three steps"
          subtitle="No design skills needed — if you can use a spreadsheet, you can do this."
        />
        <ol className="relative mt-14 grid gap-8 md:grid-cols-3">
          <div
            aria-hidden
            className="absolute left-0 right-0 top-7 hidden h-px bg-gradient-to-r from-transparent via-gold-400/50 to-transparent md:block"
          />
          {STEPS.map((s) => (
            <li key={s.n} className="relative text-center md:text-left">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-gold-300 bg-cream-50 text-maroon-800 shadow-sm md:mx-0">
                {s.icon}
              </div>
              <div className="mt-5 flex items-center justify-center gap-2 md:justify-start">
                <span className="font-serif text-2xl font-semibold text-gold-500">{s.n}.</span>
                <h3 className="font-serif text-xl font-semibold text-maroon-900">{s.title}</h3>
              </div>
              <p className="mt-2 leading-relaxed text-stone-600">{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ------------------------------ spotlight ------------------------------ */

function Spotlight() {
  return (
    <section className="mx-auto max-w-6xl px-6 py-20 sm:py-24">
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-maroon-800 to-maroon-950 p-8 text-cream-50 shadow-xl sm:p-14">
        <HeroMandala
          aria-hidden
          className="pointer-events-none absolute -bottom-24 -left-24 h-96 w-96 animate-spin-slow text-gold-300/10"
        />
        <div className="relative grid items-center gap-12 lg:grid-cols-2">
          <div>
            <Pill>The thing no one else does</Pill>
            <h2 className="mt-4 font-serif text-4xl font-semibold leading-tight">
              One guest list. The right invitation for everyone.
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-cream-100/80">
              Close family gets mehndi, sangeet, haldi, the wedding, and the reception — in
              Gujarati. A colleague gets just the reception — in English. Set it once on your guest
              list; Nimantran assembles each invitation from exactly the right cards.
            </p>
            <Link
              href="/app"
              className="mt-8 inline-block rounded-full bg-gold-400 px-6 py-3 font-semibold text-maroon-950 transition hover:bg-gold-300"
            >
              Start building yours
            </Link>
          </div>

          {/* branching diagram */}
          <div className="rounded-2xl border border-gold-300/20 bg-black/15 p-6">
            <p className="text-xs uppercase tracking-widest text-gold-300">Your guest list</p>
            <div className="mt-4 space-y-5">
              <GuestRow name="The Mehta Family" tag="Close family · Gujarati">
                {["Mehndi", "Sangeet", "Haldi", "Wedding", "Reception"].map((c) => (
                  <MiniCard key={c}>{c}</MiniCard>
                ))}
              </GuestRow>
              <div className="h-px bg-gold-300/15" />
              <GuestRow name="Mr. Rao (colleague)" tag="Reception only · English">
                <MiniCard>Reception</MiniCard>
              </GuestRow>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function GuestRow({ name, tag, children }: { name: string; tag: string; children: ReactNode }) {
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <p className="font-medium text-cream-50">{name}</p>
        <p className="text-xs text-gold-200/80">{tag}</p>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function MiniCard({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-lg border border-gold-300/40 bg-gradient-to-b from-cream-50/90 to-cream-200/90 px-3 py-1.5 text-xs font-medium text-maroon-900 shadow-sm">
      {children}
    </span>
  );
}

/* --------------------------------- faq --------------------------------- */

function Faq() {
  return (
    <section id="faq" className="scroll-mt-20 bg-cream-100 py-20 sm:py-24">
      <div className="mx-auto max-w-3xl px-6">
        <SectionHeading
          eyebrow="FAQ"
          title="Questions, answered"
          subtitle="Everything you might want to know before your first batch."
        />
        <div className="mt-10 divide-y divide-cream-300 overflow-hidden rounded-2xl border border-cream-300 bg-white">
          {FAQS.map((f) => (
            <details
              key={f.q}
              className="group px-6 py-5 [&_summary::-webkit-details-marker]:hidden"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-maroon-900">
                {f.q}
                <ChevronIcon className="h-5 w-5 shrink-0 text-gold-600 transition-transform duration-300 group-open:rotate-180" />
              </summary>
              <p className="mt-3 leading-relaxed text-stone-600">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------ final CTA ------------------------------ */

function FinalCta() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-maroon-900 to-maroon-950 py-20 text-cream-50 sm:py-24">
      <HeroMandala
        aria-hidden
        className="pointer-events-none absolute -right-20 -top-20 h-96 w-96 animate-spin-slow text-gold-300/10"
      />
      <div className="relative mx-auto max-w-2xl px-6 text-center">
        <h2 className="font-serif text-4xl font-semibold sm:text-5xl">
          Be the first to send invitations the modern way
        </h2>
        <p className="mt-4 text-lg text-cream-100/80">
          Join the early-access list, or jump straight in — no sign-up needed to try.
        </p>
        <div className="mt-8 flex flex-col items-center gap-3">
          <WaitlistForm id="cta-email" />
          <Link
            href="/app"
            className="text-sm font-medium text-gold-200 underline-offset-4 hover:underline"
          >
            Or open the early build →
          </Link>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------- footer -------------------------------- */

function SiteFooter() {
  return (
    <footer className="mt-auto bg-maroon-950 text-cream-100/70">
      <div className="mx-auto grid max-w-6xl gap-8 px-6 py-12 sm:grid-cols-3">
        <div>
          <p className="font-serif text-lg text-cream-50">
            <span className="text-gold-300">✦</span> Nimantran
          </p>
          <p className="mt-2 max-w-xs text-sm">
            Personalized, print-ready invitations for big Indian weddings.
          </p>
        </div>
        <nav aria-label="Footer" className="text-sm">
          <p className="font-medium text-cream-50">Product</p>
          <ul className="mt-3 space-y-2">
            <li>
              <a href="#features" className="transition hover:text-gold-200">
                Features
              </a>
            </li>
            <li>
              <a href="#how" className="transition hover:text-gold-200">
                How it works
              </a>
            </li>
            <li>
              <a href="#faq" className="transition hover:text-gold-200">
                FAQ
              </a>
            </li>
            <li>
              <Link href="/app" className="transition hover:text-gold-200">
                Open the app
              </Link>
            </li>
          </ul>
        </nav>
        <div className="text-sm sm:text-right">
          <p>Made in India 🇮🇳 with care.</p>
          <p className="mt-2 text-cream-100/50">© {new Date().getFullYear()} Nimantran</p>
        </div>
      </div>
    </footer>
  );
}

/* ----------------------------- shared bits ----------------------------- */

function SectionHeading({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="text-sm font-medium uppercase tracking-widest text-gold-600">{eyebrow}</p>
      <h2 className="mt-3 font-serif text-4xl font-semibold leading-tight text-maroon-900">
        {title}
      </h2>
      <p className="mt-4 text-lg leading-relaxed text-stone-600">{subtitle}</p>
    </div>
  );
}

function Pill({ children }: { children: ReactNode }) {
  return (
    <span className="inline-block rounded-full border border-gold-300/30 bg-white/10 px-3 py-1 text-xs font-medium uppercase tracking-widest text-gold-200">
      {children}
    </span>
  );
}

/* --------------------------------- icons -------------------------------- */

function svgProps() {
  return {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
}

function LayersIcon() {
  return (
    <svg {...svgProps()} className="h-5 w-5">
      <path d="m12 2 9 5-9 5-9-5 9-5Z" />
      <path d="m3 12 9 5 9-5" />
      <path d="m3 17 9 5 9-5" />
    </svg>
  );
}

function RouteIcon() {
  return (
    <svg {...svgProps()} className="h-5 w-5">
      <circle cx="6" cy="19" r="2" />
      <circle cx="18" cy="5" r="2" />
      <path d="M6 17V9a4 4 0 0 1 4-4h6" />
      <path d="M18 7v6a4 4 0 0 1-4 4H8" />
    </svg>
  );
}

function ChatIcon() {
  return (
    <svg {...svgProps()} className="h-5 w-5">
      <path d="M21 11.5a8.38 8.38 0 0 1-8.5 8.5 8.5 8.5 0 0 1-3.6-.8L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8A8.5 8.5 0 0 1 12.5 3 8.38 8.38 0 0 1 21 11.5Z" />
    </svg>
  );
}

function PrintIcon() {
  return (
    <svg {...svgProps()} className="h-5 w-5">
      <path d="M6 9V3h12v6" />
      <path d="M6 18H4a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-2" />
      <rect x="6" y="14" width="12" height="7" rx="1" />
    </svg>
  );
}

function UploadIcon() {
  return (
    <svg {...svgProps()} className="h-6 w-6">
      <path d="M12 16V4" />
      <path d="m7 9 5-5 5 5" />
      <path d="M5 16v2a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-2" />
    </svg>
  );
}

function ListIcon() {
  return (
    <svg {...svgProps()} className="h-6 w-6">
      <path d="M8 6h13" />
      <path d="M8 12h13" />
      <path d="M8 18h13" />
      <path d="M3 6h.01M3 12h.01M3 18h.01" />
    </svg>
  );
}

function SparkleIcon() {
  return (
    <svg {...svgProps()} className="h-6 w-6">
      <path d="M12 3v4M12 17v4M3 12h4M17 12h4" />
      <path d="M12 8c.7 2.3 1.7 3.3 4 4-2.3.7-3.3 1.7-4 4-.7-2.3-1.7-3.3-4-4 2.3-.7 3.3-1.7 4-4Z" />
    </svg>
  );
}

function ChevronIcon({ className }: { className?: string }) {
  return (
    <svg {...svgProps()} className={className}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function HeroMandala({ className }: { className?: string; "aria-hidden"?: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 200 200"
      fill="none"
      stroke="currentColor"
      strokeWidth="0.6"
      className={className}
    >
      <circle cx="100" cy="100" r="30" />
      <circle cx="100" cy="100" r="55" />
      <circle cx="100" cy="100" r="80" />
      <circle cx="100" cy="100" r="95" />
      {Array.from({ length: 24 }).map((_, i) => {
        const a = (i * Math.PI) / 12;
        return (
          <g key={i}>
            <line
              x1={100 + 30 * Math.cos(a)}
              y1={100 + 30 * Math.sin(a)}
              x2={100 + 95 * Math.cos(a)}
              y2={100 + 95 * Math.sin(a)}
            />
            <circle cx={100 + 67 * Math.cos(a)} cy={100 + 67 * Math.sin(a)} r="6" />
          </g>
        );
      })}
    </svg>
  );
}
