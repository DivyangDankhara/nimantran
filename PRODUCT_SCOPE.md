# Product Scope — Personalized Invitation Generator

> **Working title:** _Nimantran_ (Sanskrit/Hindi for "invitation") — placeholder, rename freely.
> **Document scope:** This file defines **the local-development phase only.** Production hosting, live payments, and the official WhatsApp Business API are explicitly out of scope here and listed under _Deferred_.
> **Status:** Draft v0.2
>
> **Changelog v0.2:** Re-ranked risks (color management and editor↔renderer fidelity are now the top risks; Indic shaping reframed as low-risk-but-protect-through-post-processing). Added ICC-based CMYK color management, a print-readiness checklist, a multi-card template/data model, text auto-fit policy, preview-uses-real-render-path, an honorific data model, and PDF box/crop-mark handling. Added a **guest mode** (use without login, limited feature set). Resolved the §15 open questions (Konva, Better Auth, multi-card schema from Phase 0).

---

## 1. One-line summary

A web tool that takes one invitation design plus a guest list and automatically generates a separate, personalized PDF invitation for every guest — built India-first, with correct Indic-language rendering and print-ready output.

## 2. Problem & opportunity

Hosts of large events (weddings especially) personalize invitations by hand — editing a name, family, or function list 200+ times. Existing batch tools (Canva Bulk Create, CraftMyPDF, Bannerbear) solve the generic case but handle Indian weddings poorly: they struggle with regional-language shaping (Gujarati, Hindi), multi-card invitation sets, per-guest function lists, WhatsApp distribution, and print-grade output.

The opportunity is a focused, India-first product that does exactly those things well. The local-development phase exists to prove the core technical wedge — correct multi-language batch PDF generation — before investing in deployment or paid services.

## 3. Target user (primary persona)

A host or family member organizing an Indian wedding, comfortable with a spreadsheet but not a designer. They have a guest list (often in Excel/WhatsApp), an invitation design (image or PDF), and need each guest's invite personalized — sometimes in different languages and with different functions per guest. Secondary users: small print shops and event planners producing invites for clients.

## 4. Goals & non-goals (local phase)

**Goals**

- Prove the end-to-end pipeline: design once → import list → generate N personalized PDFs → download.
- Render Gujarati, Hindi, and English correctly (correct shaping, embedded fonts).
- Produce **print-ready** output for at least one template path, meeting the full print-readiness checklist (below) — not just "300 DPI".
- Run **entirely on a local machine for free** — no paid services, no cloud.

**Print-readiness checklist** _(what "print-ready" actually means — replaces the loose "300 DPI, CMYK, bleed")_

1. **Fonts** — embedded and subset in the output PDF (text stays vector, so it is resolution-independent; DPI does not apply to text).
2. **Raster** — the uploaded background image is supplied/stored at **≥300 DPI for the physical card size** (DPI only applies to raster content).
3. **Geometry** — PDF **TrimBox + BleedBox** set correctly, with optional **crop marks**. Chromium emits none of this; it is added in post-processing (see §10).
4. **Color** — converted to **CMYK via an ICC profile** (default target: **FOGRA39 / Coated**, configurable per project), not a naive device conversion.

**Non-goals (this phase)**

- No production deployment, scaling, or multi-tenant hardening.
- No real-money payments (sandbox/stub only).
- No official WhatsApp Business API (use free `wa.me` links instead).
- No mobile apps; web only.
- No design-template marketplace.

## 5. Core features (MVP)

The minimum that makes the product real, in rough build order:

1. **Project dashboard** — create, list, open, and delete invitation projects.
2. **Template editor** — upload a background (flat image, e.g. JPG/PNG) and place bound text fields (`{{guest_name}}`, `{{family}}`, `{{date}}`, `{{venue}}`) with control over font, size, color, and position. Layout is saved as a structured **manifest in a physical coordinate system (mm, origin top-left, with card size + bleed)** — the manifest is the single source of truth, not the on-screen canvas and not a flattened image (see §10 editor↔renderer fidelity). Each field carries a **text-fit policy** (`shrink-to-fit` with a min font size | `wrap` with max lines | `clip`) so variable-length per-guest values (e.g. long names) behave predictably. A template owns an **ordered set of cards** (see §11), each with its own background and fields.
3. **Recipient data** — import a guest list via CSV/XLSX, plus manual add/edit. Map columns to template fields.
4. **Single preview** — render one chosen guest's invitation to verify layout, fonts, and fit before batch. **Preview runs one real render job through the same worker render path** (not a separate canvas export), so what you preview is exactly what the batch produces.
5. **Batch generator** — generate one PDF per guest asynchronously via a job queue and render workers; show live progress.
6. **Downloads** — download a single PDF or all invites as a ZIP.
7. **Multi-language rendering** — correct Gujarati/Hindi/English shaping with embedded Noto fonts. _(Core differentiator; in MVP because it is the whole point.)_
8. **Free WhatsApp send** — generate a per-guest `wa.me` click-to-send link with a prefilled message so the host can forward each invite manually at zero cost.

### Access modes: guest vs. signed-in

The app is usable **without login** (guest mode) so a first-time host can try the core flow before committing, with only a limited feature set; signing in unlocks the rest.

| Capability                        | Guest (no login)                    | Signed-in               |
| --------------------------------- | ----------------------------------- | ----------------------- |
| Template editor + field placement | ✅                                  | ✅                      |
| Import guest list                 | ✅ **capped** (e.g. ≤10 rows)       | ✅ full                 |
| Single preview (real render path) | ✅                                  | ✅                      |
| Batch generation                  | ✅ **capped + watermarked** sample  | ✅ full, un-watermarked |
| Downloads (single PDF / ZIP)      | ⚠️ single watermarked sample only   | ✅ full ZIP             |
| `wa.me` links                     | ❌                                  | ✅                      |
| **Saved/persistent projects**     | ❌ ephemeral (browser session only) | ✅ persisted            |

Guest work lives in an **ephemeral, session-scoped project** with no server-side persistence beyond the render job's lifetime; nothing is tied to a User. Caps and watermarking are the levers that keep guest mode useful-but-limited (exact numbers are tunable). Signing in promotes the in-progress guest project into a saved, owned Project. _(Auth wiring: see §9.)_

## 6. Differentiating features (MVP+ / fast-follow)

Defined now, built right after the MVP core proves out:

- **Conditional multi-function invites** — a guest's invite contains only the function cards (mehndi, sangeet, haldi, wedding, reception) they're invited to, driven by per-guest flags. This is the single biggest thing global tools cannot do.
- **Per-guest language** — generate Gujarati for relatives, English for colleagues, from a language column.
- **Honorific logic** — auto-apply "Shri / Smt. / Dr. / & Family" rules, driven by the Guest `gender` / `marital_status` / `title` / `language` columns through a rules table. Note honorific forms are **language-specific** (Gujarati forms differ from the romanized ones), so the rules table is keyed by language.

## 7. Explicitly deferred (later phases)

RSVP collection and dashboard; per-guest QR codes and event check-in; official WhatsApp Business API via an Indian BSP; live Razorpay payments and subscription tiers; overlaying text onto uploaded _vector_ PDFs (MVP supports flat-image backgrounds only); print-shop ordering integration; production deployment and containerized hosting.

## 8. Primary user flow

Create project → upload/design template and place bound fields → import guest list (CSV/XLSX) → map columns to fields → preview one guest → run batch generation → watch progress → download single PDFs or ZIP → (optionally) copy per-guest `wa.me` links to share.

## 9. Tech stack (local, all free / open-source)

| Layer                        | Technology                                                                                                                                                                                                                                                                                               |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend                     | Next.js + TypeScript, Tailwind + shadcn/ui, TanStack Query, Zustand                                                                                                                                                                                                                                      |
| Editor canvas                | **Konva.js + react-konva** (build in-house) — chosen for a lean React fit for bound-field placement; the manifest, not the canvas lib, is the source of truth                                                                                                                                            |
| API                          | NestJS with **tRPC** (standalone `@trpc/server` adapter mounted on Nest; `nestjs-trpc` lags Nest's major version) — single end-to-end typed RPC story, no parallel REST surface                                                                                                                          |
| Auth                         | **Better Auth / Auth.js** (local, embedded) — Keycloak deferred to the production phase to cut a container + realm config. Supports **guest mode**: routes are reachable anonymously with a session-scoped identity; the limited feature set (see §5) is enforced server-side, not just hidden in the UI |
| Queue                        | BullMQ on Redis / Valkey                                                                                                                                                                                                                                                                                 |
| Render workers               | Node + Playwright (headless Chromium)                                                                                                                                                                                                                                                                    |
| Print pipeline               | Ghostscript (**ICC-based RGB→CMYK**, default FOGRA39/Coated) + **`pdf-lib`/qpdf** (TrimBox/BleedBox + crop marks, which Chromium does not emit), Noto fonts (Gujarati, Devanagari, Latin) embedded + subset                                                                                              |
| Database                     | PostgreSQL + Drizzle ORM                                                                                                                                                                                                                                                                                 |
| Object storage               | MinIO (S3-compatible, local)                                                                                                                                                                                                                                                                             |
| Containers (local deps only) | Docker / Docker Compose for Postgres, Redis, MinIO (Keycloak only if adopted later; Better Auth needs no container)                                                                                                                                                                                      |

The render worker (Playwright + Chromium + Ghostscript + fonts) is the core engine and the only component that must be containerized early — Chromium's system dependencies make a container the reliable way to match behavior across machines. Application code (Next.js, NestJS, workers) runs natively for fast hot-reload during development.

## 10. Architecture (tiers)

- **Client** — Next.js SPA: dashboard + canvas template editor.
- **Application** — NestJS API: auth, projects, guests, templates, batch orchestration. Owns no rendering.
- **Async & rendering** — BullMQ queue fans out one job per guest; Node render workers inject data into the template, render each included card, and produce a print-ready PDF (see render sub-steps below).
- **Data** — PostgreSQL for relational + JSONB data; MinIO for uploaded designs, generated PDFs, and ZIPs.
- **External (stubbed locally)** — payments in sandbox; WhatsApp via free `wa.me` links.

**Render worker sub-steps (per guest):** (1) layout from the manifest — the worker reproduces the manifest 1:1 using the **same canvas layout engine the editor uses, run headless in Chromium**, so editor and output share one code path; (2) drive Chromium to a vector PDF with fonts embedded + subset; (3) **PDF geometry** — set TrimBox/BleedBox and optional crop marks via `pdf-lib`/qpdf (Chromium emits none); (4) **managed color** — Ghostscript ICC conversion sRGB→CMYK against the project's target profile. A multi-card guest renders each included card and concatenates to one PDF.

**Editor↔renderer fidelity:** because the editor canvas and a naive HTML render are different layout engines, the manifest (physical mm units) is authoritative and the _same_ layout engine runs in both places. A CI check pixel-diffs the editor preview against the worker render to catch drift.

**Managed color subsystem:** RGB→CMYK is never a naive device conversion — it always goes through an ICC profile (source sRGB → target CMYK profile stored on the Project), validated against a printed proof.

**ZIP packaging** is **streamed** (`archiver`) directly from MinIO to the client, never buffered fully in memory, so 200+ PDFs don't blow the worker's heap.

The pipeline is fire-and-forget: the API enqueues and returns immediately; the browser polls/streams progress; a worker crash re-queues a single guest, never the whole batch.

## 11. Data model (sketch)

- **User** — account / owner. **Optional in guest mode**: a guest session has no User, so a Project may be either owned (signed-in) or anonymous/session-scoped (guest). Signing in promotes an anonymous Project to an owned one.
- **Project** — an event; belongs to a User (or is session-scoped + ephemeral in guest mode). Holds the **target CMYK ICC profile** choice (default FOGRA39/Coated) and physical card size + bleed.
- **Template** — belongs to a Project; owns an **ordered set of Cards**. (The headline differentiator — conditional multi-function invites — needs this multi-card shape, so the schema is multi-card from Phase 0 even though the _conditional logic_ ships in Phase 4.)
- **Card** — one card in a template's set (e.g. main invite, mehndi, sangeet, haldi, reception); has its own flat-image background reference and layout manifest (JSONB), in physical (mm) coordinates with bleed.
- **TemplateField** — field key, type, font, size, color, position, and **fit policy** (`shrink-to-fit` min size | `wrap` max lines | `clip`); belongs to a Card (or embedded in the card manifest).
- **Guest** — per-guest field values (JSONB); plus structured columns for honorific logic — `language`, `gender`, `marital_status`, `title` — and **per-card inclusion flags** (which cards this guest receives, for conditional invites); belongs to a Project.
- **Batch** — a generation run; tracks status and counts.
- **RenderJob** — one per guest per batch; status pending → rendered → failed, with an idempotency key.
- **GeneratedFile** — output PDF / ZIP reference in MinIO.

## 12. Local build milestones

- **Phase 0 — Foundations:** monorepo, local dependency services up via Docker Compose, **Better Auth/Auth.js with guest-session support** (anonymous + signed-in, server-enforced feature gating), **multi-card database schema** (User-optional Projects, Template→Cards, per-card inclusion flags, honorific columns, project ICC profile), shared template-manifest type package (physical mm coordinate system).
- **Phase 1 — Projects & editor:** project CRUD; Konva editor with background upload and bound field placement (incl. fit policy); save/load manifest; the layout engine used here is the one the worker will reuse headless.
- **Phase 2 — Data & preview:** CSV/XLSX import, manual entry, column-to-field mapping, single-guest preview render **through the real worker render path**.
- **Phase 3 — Batch pipeline:** queue + worker, Playwright render, **PDF box/crop-mark step (`pdf-lib`)**, **Ghostscript ICC RGB→CMYK**, Noto font embedding + subsetting, **golden-file shaping test** in CI, **editor↔worker pixel-diff check**, streamed ZIP packaging, downloads, live progress. _Gate: one printed proof validated before this phase is "done"._
- **Phase 4 — Differentiators:** conditional multi-function invites (using the multi-card schema from Phase 0), per-guest language, honorifics, `wa.me` link generation.

## 13. Success criteria (local MVP)

The local phase is "done" when, on a developer's machine with no paid services, a user can: upload a flat-image invitation design, place bound fields, import a CSV of guests, generate one personalized PDF per guest with **correct Gujarati and English shaping** (the **print-validated language set** for v1; **Hindi is supported but not the gating criterion**), produce at least one output meeting the full **print-readiness checklist** in §4 (embedded+subset fonts, ≥300 DPI raster background, TrimBox/BleedBox + crop marks, ICC CMYK) **validated against a printed proof**, see a **single preview that matches the batched output** (same render path), and download the full set as a streamed ZIP — with the batch surviving a worker restart without duplicates.

## 14. Key risks

_(Re-ranked in v0.2 — the two hardest problems are color and fidelity, not shaping.)_

1. **Print color management (highest)** — Chromium emits **RGB only**; a naive RGB→CMYK conversion produces muddy, unpredictable color, and the saturated gold/red palette of wedding invites is exactly where gamut mapping fails and print shops reject output. (Mitigated by an **ICC-managed color subsystem** — source sRGB → target CMYK profile — and a **printed-proof gate** before Phase 3 is done.)
2. **Editor↔renderer fidelity** — the editor canvas and the worker's render are different layout engines, so positions/wrapping can silently diverge and the WYSIWYG editor lies about the output. (Mitigated by making the **manifest authoritative**, running the **same layout engine in both places**, and a **CI pixel-diff** between preview and worker render.)
3. **PDF geometry** — bleed/trim is more than a margin: it requires correct **TrimBox/BleedBox + crop marks**, which Chromium does not emit. (Owned by the `pdf-lib`/qpdf post-step.)
4. **Chromium environment** — system-dependency drift across machines. (Mitigated by containerizing the worker early.)
5. **Script shaping (lower than it looks)** — Chromium/HarfBuzz + Noto handles Gujarati/Devanagari well; the real risk is **post-processing undoing correct shaping** (Ghostscript de-subsetting/re-distilling). (Mitigated by embedding+subsetting fonts before GS, `-dSubsetFonts -dEmbedAllFonts`, and a **golden-file shaping test** on every build.)
6. **Text overflow** — variable-length per-guest values in fixed boxes. (Mitigated by the per-field **fit policy** in §5/§11.)
7. **Scope creep** — RSVP, QR, payments, and deployment are tempting; they stay deferred until the local MVP criteria are met.

## 15. Resolved decisions (v0.2)

The v0.1 open questions are now decided:

- **Editor library → Konva.js + react-konva.** Leaner and a cleaner React fit for bound-field placement than Fabric. Secondary to the real decision (the manifest is the source of truth and the same layout engine runs in editor and worker — see §10).
- **Auth → Better Auth / Auth.js (local, embedded).** Full Keycloak is a whole extra container + realm config for a single-user local proof; deferred to the production phase.
- **Conditional multi-function invites → Phase 4 logic, multi-card schema from Phase 0.** The data model and manifest are multi-card-aware from the start (§11) so the fast-follow needs no schema refactor; only the conditional inclusion _logic_ waits for Phase 4.

### Remaining open questions

- Which CMYK ICC profile do target print shops actually expect (FOGRA39 is a sensible default, but Indian print houses may specify their own)? Resolve during the Phase 3 proof gate.
- Crop marks: required by the target print shop, or trim/bleed boxes alone sufficient?
