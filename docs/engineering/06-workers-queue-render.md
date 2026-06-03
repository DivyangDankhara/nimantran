# 06 — Workers, Queue & Render Pipeline

Back to [index](./README.md). Applies to `apps/worker` and the BullMQ usage in `apps/api`.

This is the **core engine and the riskiest subsystem** ([PRODUCT_SCOPE §9/§10/§14](../../PRODUCT_SCOPE.md)): correct multi-language shaping, ICC CMYK color, and print geometry. Treat reproducibility as a product requirement.

## Layout

```
apps/worker/src/
├─ queues/                 # queue + worker registration, connection, concurrency
├─ jobs/
│  └─ render-guest/        # one job type per directory
│     ├─ render-guest.processor.ts   # thin: parse payload → call pipeline → report
│     ├─ render-guest.payload.ts     # Zod schema for the job payload
│     └─ pipeline/                   # the actual steps (pure-ish, testable)
│        ├─ layout.ts · to-pdf.ts · pdf-geometry.ts · color.ts · watermark.ts
├─ render/                 # Chromium/Playwright lifecycle, browser pool
├─ assets/fonts/           # pinned Noto fonts (Gujarati, Devanagari, Latin)
└─ main.ts
```

## Queue conventions (BullMQ)

- **One BullMQ queue per job type** with a clear name (`render-guest`, `package-zip`). The API enqueues; workers consume. The API never renders ([04](./04-backend-nestjs-trpc.md)).
- **Job payloads are Zod-validated** at enqueue and again at the top of the processor. Payloads carry **ids and the correlation id**, not large blobs — the worker fetches inputs from Postgres/MinIO.
- **Fan-out granularity is per guest** ([PRODUCT_SCOPE §10](../../PRODUCT_SCOPE.md)): one `render-guest` job per guest per batch, so a single failure re-queues one guest, never the whole batch.
- **Idempotency is mandatory.** Each job uses a stable `jobId` / idempotency key (e.g. `batchId:guestId`) that matches `render_jobs.idempotency_key` ([05](./05-database-drizzle.md)). A re-run must be a no-op if the output already exists — check, then produce.
- Configure **retries with backoff** and a **dead-letter / failed state**; failed jobs record a typed reason on `render_jobs`. Set sane `concurrency` per worker tuned to Chromium memory, not unbounded.
- Workers are **stateless and horizontally runnable**; never hold per-batch state in process memory across jobs.
- Progress is reported by **updating `render_jobs` / `batches` counts** (the source of truth the API reads), optionally augmented by BullMQ events. The browser polls/streams from the API, not from BullMQ directly.

## Render pipeline (per guest)

The pipeline is an ordered set of small, individually testable steps. **No single mega-function.**

1. **Layout** (`layout.ts`) — load the card manifest(s) for the guest's _included_ cards, inject guest data, apply honorifics and the per-field **fit policy**. This uses the **same layout code as the editor** (`@nimantran/manifest`) — do not reimplement positioning/wrapping here. See [03](./03-frontend-nextjs.md).
2. **Render to PDF** (`to-pdf.ts`) — drive Chromium via the shared browser pool to a **vector PDF** with **fonts embedded + subset**. Text stays vector (resolution-independent); only the background raster needs ≥300 DPI. One PDF per card, in order.
3. **Geometry** (`pdf-geometry.ts`) — set **TrimBox + BleedBox** and optional **crop marks** via `pdf-lib`/qpdf (Chromium emits none), then **concatenate** the guest's cards into one PDF.
4. **Color** (`color.ts`) — Ghostscript **ICC** conversion sRGB → the project's target CMYK profile (default FOGRA39/Coated). Never a naive device conversion. Pass `-dSubsetFonts=true -dEmbedAllFonts=true` so post-processing **never de-subsets or re-distills** already-correct Indic glyphs.
5. **Watermark** (`watermark.ts`) — applied **only** when the API flagged the job as guest/sample output ([04](./04-backend-nestjs-trpc.md)); the worker reads the flag, it doesn't decide policy.
6. **Persist** — upload to MinIO under the deterministic key, record `generated_files` + flip `render_jobs.status` → `rendered` in a transaction ([05](./05-database-drizzle.md)).

**Pipeline rules**

- Each step is a **pure-ish function**: inputs in, artifact out, no hidden globals. Side effects (browser, GS, MinIO) are injected, so steps can be unit/golden tested ([07](./07-testing-qa.md)).
- **Fonts are pinned and bundled** in `assets/fonts/`; never rely on system fonts (reproducibility + shaping correctness). The render container provides Chromium/HarfBuzz.
- **Determinism:** given the same manifest + data + profile, output bytes (or rendered pixels within tolerance) must be stable. No timestamps/random ids baked into the visible output.

## Chromium / Playwright

- Use a **shared browser pool**, not a browser-per-job (launch is expensive). Reuse contexts/pages with strict cleanup; a leaked page is a memory bug.
- The render worker is the **one component containerized early** ([PRODUCT_SCOPE §9](../../PRODUCT_SCOPE.md)) — Chromium system deps must match across machines. Pin the Playwright + Chromium versions exactly.
- Set explicit viewport/scale derived from the manifest's physical size; never rely on defaults.
- Always `try/finally` close pages/contexts; a crashed render must not wedge the pool.

## ZIP packaging

- The `package-zip` job **streams** (`archiver`) PDFs from MinIO straight into a ZIP object in MinIO — never buffer all PDFs in memory ([PRODUCT_SCOPE §10](../../PRODUCT_SCOPE.md)). Stream in, stream out.
- ZIP is produced only after its batch's render jobs are all `rendered`; it records its own `generated_files` row.

## Failure & observability

- Distinguish **transient** (Chromium crash, MinIO blip → retry with backoff) from **permanent** (invalid manifest, missing glyph coverage → fail fast, record reason, no retry).
- Every log line and DB write carries the **correlation id** propagated from the API enqueue, so one guest's render is traceable end-to-end.
- A render failure is recorded against the single `render_job`; the batch continues. Re-running the batch only re-queues failed/pending guests (idempotency makes this safe).
