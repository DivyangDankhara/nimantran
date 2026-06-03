# 07 — Testing & QA

Back to [index](./README.md). Applies to every package; some gates are product-specific.

## Philosophy

- **Test behavior, not implementation.** Assert on observable outputs and contracts, not private internals.
- **The test pyramid:** many fast unit tests, fewer integration tests, a small number of end-to-end tests. Don't push everything to slow E2E.
- A bug fix lands **with a regression test** that fails before the fix and passes after.
- Tests are first-class code: same TypeScript and lint rules, no `any`, readable names.

## Layers & tooling

| Layer           | Tool                                             | What it covers                                                                                            |
| --------------- | ------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| Unit            | Vitest                                           | pure functions: layout/fit math, honorific rules, column mapping, Zod schemas, services with mocked repos |
| Integration     | Vitest + Testcontainers (Postgres, Redis, MinIO) | repositories, tRPC procedures end-to-end against a real DB, queue enqueue→consume                         |
| Render (golden) | Vitest + image/PDF compare                       | shaping correctness, color, geometry (see below)                                                          |
| E2E             | Playwright Test                                  | the primary user flow: create → editor → import → preview → batch → download                              |

- **No network or real services in unit tests** — repositories and external clients are injected and mocked.
- **Integration tests use ephemeral containers**, not a developer's local DB; each test run gets a clean schema via migrations ([05](./05-database-drizzle.md)).

## Naming & structure

- Test files mirror source: `map-columns.ts` → `map-columns.test.ts`, co-located.
- Describe blocks name the unit; test names read as behavior: `it("shrinks font to fit a long Gujarati name within max lines")`.
- Use **builders/factories** for fixtures (`makeGuest({ language: "gu" })`), not copy-pasted object literals.
- Arrange-Act-Assert with clear separation; one logical assertion target per test.

## Product-specific gates (the risk areas from PRODUCT_SCOPE §14)

These are not optional — they guard the product's whole reason to exist.

1. **Golden-file shaping tests** — render known Gujarati/Hindi/English strings and **diff against committed reference images/PDFs**. Run on every build. A diff beyond a tiny tolerance fails CI. This is what stops a Ghostscript/Chromium/font change from silently breaking Indic shaping ([06](./06-workers-queue-render.md)).
2. **Editor↔renderer pixel-diff** — render a card in the editor's layout engine and in the headless worker from the **same manifest**, then pixel-diff. Divergence is a bug (the manifest must produce identical output in both paths — [03](./03-frontend-nextjs.md)). Treat the tolerance as a contract; don't loosen it to make a test pass.
3. **Print-readiness assertions** — automated checks on output PDFs: fonts embedded + subset, **TrimBox/BleedBox present and correct**, color space is CMYK with the expected ICC profile, background raster ≥300 DPI for the physical size. (The final color fidelity still has a human **printed-proof gate** before Phase 3 is "done".)
4. **Idempotency/restart test** — enqueue a batch, kill a worker mid-run, restart, and assert: every guest produced exactly once, no duplicates, counts correct ([06](./06-workers-queue-render.md)). This validates [PRODUCT_SCOPE §13](../../PRODUCT_SCOPE.md)'s "survives a worker restart without duplicates".
5. **Guest-limit enforcement** — tests assert gated actions fail **server-side** for a guest session (capped import, watermark applied, no `wa.me`, no persistence), independent of any UI state ([04](./04-backend-nestjs-trpc.md)).

## Coverage & quality gates (CI)

- CI runs, and merge is blocked unless all pass: `typecheck`, `lint` (zero warnings), `test` (unit + integration), the golden/pixel/print gates, and a fresh-DB migration check.
- **Coverage floor** on changed packages (e.g. lines/branches ≥ an agreed threshold); coverage is a guardrail, not a target to game — a high number with weak assertions is worse than honest mid coverage.
- Flaky tests are **fixed or quarantined immediately**, never re-run until green. A flaky render/E2E test usually signals a real nondeterminism bug ([06](./06-workers-queue-render.md)).
- E2E runs against the docker-compose stack; render gates run in the **same container image** as production rendering so results are representative.

## What QA reviews on every change

- Does it have tests at the right layer (logic → unit, boundary → integration)?
- For anything touching layout/render/color: are the relevant product gates updated or added?
- Are error and edge paths tested (empty guest list, missing column, oversized import, missing glyph coverage, worker crash)?
- Are fixtures realistic — including **non-Latin names and multi-card guests**, not just `"John Doe"`?
