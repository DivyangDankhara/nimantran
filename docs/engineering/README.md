# Engineering Standards — Nimantran

> **Status:** v1.0 · **Applies to:** the local-development phase defined in [`PRODUCT_SCOPE.md`](../../PRODUCT_SCOPE.md).
>
> This is the **cornerstone reference for all coding in this repo.** Every change — by a human or by Claude — must follow these documents. When a rule here conflicts with habit, the rule wins. When the docs are silent, follow the closest existing pattern in the codebase and, if it's a recurring decision, add a rule here.

## How to use these documents

1. **Before writing code in an area, read the matching doc.** Don't guess conventions.
2. **Prefer reuse over novelty.** Search for an existing utility, component, or pattern before adding one.
3. **Consistency beats personal preference.** If the codebase already does X one way, match it even if you'd do it differently.
4. **Changes to standards are PRs too.** Update the relevant doc in the same PR that introduces a new pattern, and note it in [§ Changelog](#changelog).

## Index

| #   | Document                                                     | Covers                                                                                                      |
| --- | ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| 00  | [README.md](./README.md) (this file)                         | How to use the standards; cross-cutting principles                                                          |
| 01  | [01-monorepo-and-tooling.md](./01-monorepo-and-tooling.md)   | Repo layout, pnpm workspaces + Turborepo, package naming, env, scripts, formatting/linting                  |
| 02  | [02-typescript.md](./02-typescript.md)                       | TypeScript rules shared by every package                                                                    |
| 03  | [03-frontend-nextjs.md](./03-frontend-nextjs.md)             | Next.js App Router, routing, components, Tailwind + shadcn/ui, TanStack Query, Zustand, the Konva editor    |
| 04  | [04-backend-nestjs-trpc.md](./04-backend-nestjs-trpc.md)     | NestJS modules, tRPC routers, validation, error handling, auth + guest mode                                 |
| 05  | [05-database-drizzle.md](./05-database-drizzle.md)           | Drizzle schema, naming, migrations, JSONB, the repository pattern                                           |
| 06  | [06-workers-queue-render.md](./06-workers-queue-render.md)   | BullMQ jobs, idempotency, the Playwright → pdf-lib → Ghostscript render pipeline                            |
| 07  | [07-testing-qa.md](./07-testing-qa.md)                       | Test pyramid, naming, golden-file shaping tests, editor↔render pixel-diff, coverage gates                   |
| 08  | [08-git-ci.md](./08-git-ci.md)                               | Branching, conventional commits, PR rules, CI gates                                                         |
| 09  | [09-dependency-management.md](./09-dependency-management.md) | Version-currency policy: latest-stable by default via Renovate, exact pins + lockfile, render-dep carve-out |

## Cross-cutting principles (apply everywhere)

- **The manifest is the single source of truth** for layout (physical mm units). The editor and the render worker both consume it; neither invents geometry. See [03](./03-frontend-nextjs.md) and [06](./06-workers-queue-render.md).
- **Types are shared, never duplicated.** Cross-boundary contracts live in `packages/contracts` and `packages/manifest`. The frontend never redefines a backend type.
- **Validate at every boundary with Zod.** HTTP/tRPC input, queue job payloads, file uploads, and env vars are all parsed, never trusted.
- **Feature gating (guest vs. signed-in) is enforced server-side**, never only hidden in the UI. See [04](./04-backend-nestjs-trpc.md).
- **No business logic in controllers/routers or React components.** Logic lives in services and pure functions that can be unit-tested without a framework.
- **Errors are typed and explicit.** No swallowed catches; no `any` on a caught error without narrowing.
- **Everything async that can fail is idempotent and retry-safe.** See [06](./06-workers-queue-render.md).
- **Accessibility and i18n are not optional** — the product renders Gujarati/Hindi/English; never hardcode user-facing strings in a way that assumes Latin script or LTR-only layout.
- **Stay on latest-stable dependencies** — exact-pinned and kept current by Renovate, gated by CI; render-affecting packages update deliberately to protect reproducible output. See [09](./09-dependency-management.md).

## Stack at a glance

| Layer    | Choice                                                                          | Doc                                                                |
| -------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Monorepo | pnpm workspaces + Turborepo                                                     | [01](./01-monorepo-and-tooling.md)                                 |
| Frontend | Next.js (App Router) + TS, Tailwind + shadcn/ui, TanStack Query, Zustand, Konva | [03](./03-frontend-nextjs.md)                                      |
| Backend  | NestJS + tRPC (standalone adapter), Zod                                         | [04](./04-backend-nestjs-trpc.md)                                  |
| Auth     | Better Auth / Auth.js (+ guest mode)                                            | [04](./04-backend-nestjs-trpc.md)                                  |
| Data     | PostgreSQL + Drizzle ORM                                                        | [05](./05-database-drizzle.md)                                     |
| Async    | BullMQ on Redis/Valkey                                                          | [06](./06-workers-queue-render.md)                                 |
| Render   | Playwright (Chromium) + pdf-lib/qpdf + Ghostscript (ICC) + Noto                 | [06](./06-workers-queue-render.md)                                 |
| Storage  | MinIO (S3-compatible)                                                           | [05](./05-database-drizzle.md), [06](./06-workers-queue-render.md) |

## Changelog

- **v1.1** — Added [09 — Dependency Management & Version Currency](./09-dependency-management.md) (latest-stable policy, Renovate, render-dep carve-out) and the matching `/renovate.json`.
- **v1.0** — Initial standards covering the full local-phase stack.
