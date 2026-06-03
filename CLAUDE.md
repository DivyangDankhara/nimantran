# CLAUDE.md — Nimantran

Personalized invitation generator (India-first batch PDF). This file orients any contributor — human or Claude — and points to the rules that govern all work here.

## Read these before coding

1. **[PRODUCT_SCOPE.md](./PRODUCT_SCOPE.md)** — what we're building and why, the local-phase scope, risks, and decisions. Source of truth for _product_ intent.
2. **[docs/engineering/](./docs/engineering/README.md)** — the **cornerstone coding standards**. Source of truth for _how_ we build. Start at the [index](./docs/engineering/README.md), then read the doc matching the area you're touching.

**These standards are binding.** Follow them on every change. When a rule and a habit conflict, the rule wins. When the docs are silent, match the nearest existing pattern; if it's a recurring decision, add a rule (in the same PR) rather than inventing a one-off.

## Where the standards live

| Area you're working in                                           | Read                                                                       |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Repo setup, packages, tooling, naming                            | [01-monorepo-and-tooling](./docs/engineering/01-monorepo-and-tooling.md)   |
| Any TypeScript                                                   | [02-typescript](./docs/engineering/02-typescript.md)                       |
| Frontend (`apps/web`) — routing, components, state, Konva editor | [03-frontend-nextjs](./docs/engineering/03-frontend-nextjs.md)             |
| Backend (`apps/api`) — tRPC, services, auth, guest mode          | [04-backend-nestjs-trpc](./docs/engineering/04-backend-nestjs-trpc.md)     |
| Database / storage (`@nimantran/db`, MinIO)                      | [05-database-drizzle](./docs/engineering/05-database-drizzle.md)           |
| Workers / queue / render pipeline (`apps/worker`)                | [06-workers-queue-render](./docs/engineering/06-workers-queue-render.md)   |
| Tests & QA gates                                                 | [07-testing-qa](./docs/engineering/07-testing-qa.md)                       |
| Git, commits, PRs, CI                                            | [08-git-ci](./docs/engineering/08-git-ci.md)                               |
| Dependencies & version currency                                  | [09-dependency-management](./docs/engineering/09-dependency-management.md) |

## Non-negotiables (the short version)

- **The manifest is the single source of truth for layout** (physical mm). The editor and the worker run the _same_ layout code from `@nimantran/manifest` — never reimplement geometry. (Fidelity is risk #2.)
- **Validate every boundary with Zod**; cross-boundary data is `unknown` until parsed. No `any`.
- **Routers/components stay thin** — logic lives in services and pure functions.
- **Feature gating (guest vs. signed-in) is enforced server-side.** UI disabling is UX, not a boundary.
- **Rendering is idempotent and per-guest** — a crash re-queues one guest, never the batch; outputs are reproducible.
- **Color is ICC-managed CMYK; geometry sets TrimBox/BleedBox; fonts are embedded+subset and never de-subsetted.** (Color is risk #1.)
- **Product gates are mandatory in CI:** golden-file shaping, editor↔render pixel-diff, print-readiness, idempotency/restart, guest-limit enforcement.
- **Dependencies stay on latest stable**, exact-pinned and kept current by Renovate gated by CI — except render-affecting packages, which bump deliberately and re-bless golden files. ([09](./docs/engineering/09-dependency-management.md))

## Repo layout (see [01](./docs/engineering/01-monorepo-and-tooling.md))

```
apps/{web,api,worker}   ·   packages/{contracts,manifest,db,config,ui}
infra/docker            ·   docs/engineering
pnpm + Turborepo
```

## Common commands

> The repo is in early setup; these are the standard scripts every package exposes ([01](./docs/engineering/01-monorepo-and-tooling.md)). Use `turbo run <script>` from the root.

- `pnpm install` — install all workspaces
- `pnpm services:up` — start Postgres, Redis, MinIO via docker-compose
- `turbo run dev` — run apps in watch mode
- `turbo run typecheck lint test` — the local pre-push trio
- `turbo run build` — build everything

## Working agreement for Claude

- Before editing an area, open the matching standards doc; don't guess conventions.
- Prefer reuse: search for an existing utility/component/pattern before adding new code.
- When a new dependency is genuinely needed, add it at its **latest stable** version, exact-pinned, in the package that uses it ([09](./docs/engineering/09-dependency-management.md)). Render-affecting deps follow the carve-out.
- Commit/push only when asked; follow [08-git-ci](./docs/engineering/08-git-ci.md) (Conventional Commits, atomic changes, green CI).
- If you introduce a new convention, update the relevant standards doc in the same change.
