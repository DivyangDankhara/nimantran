# 01 — Monorepo & Tooling

Back to [index](./README.md).

## Tooling choices (fixed for this phase)

- **Package manager:** `pnpm` (workspaces). Never `npm`/`yarn` — a single lockfile, `pnpm-lock.yaml`, is committed.
- **Task runner:** Turborepo (`turbo`) for build/test/lint orchestration and caching.
- **Node:** version pinned in `.nvmrc` and `package.json#engines`. Use that version; don't assume a globally installed one.
- **Language:** TypeScript everywhere. No plain `.js` in `apps/` or `packages/` except generated output.

## Repository layout

```
nimantran/
├─ apps/
│  ├─ web/                 # Next.js frontend (App Router)
│  ├─ api/                 # NestJS + tRPC application server
│  └─ worker/              # BullMQ render workers (Playwright + Ghostscript)
├─ packages/
│  ├─ contracts/           # tRPC router type + shared Zod input/output schemas (web ⇄ api)
│  ├─ manifest/            # template-manifest types + Zod (the layout source of truth)
│  ├─ db/                  # Drizzle schema, migrations, typed client
│  ├─ config/              # shared tsconfig, eslint, prettier, tailwind preset
│  └─ ui/                  # shared shadcn/ui primitives reused across apps
├─ infra/
│  └─ docker/              # docker-compose.yml for postgres, redis, minio
├─ docs/engineering/       # these standards
├─ scripts/                # repo-level dev/ops scripts (ts or sh)
├─ .nvmrc · package.json · pnpm-workspace.yaml · turbo.json · CLAUDE.md
```

**Rules**

- **`apps/` are deployables; `packages/` are libraries.** An app may depend on packages; a package must NOT depend on an app.
- **No cross-app imports.** `web` and `api` communicate only through `packages/contracts`. `worker` and `api` share `packages/db` and `packages/manifest`, never each other's source.
- **One responsibility per package.** If two packages always change together, consider merging; if one package has two unrelated concerns, split it.

## Package naming & boundaries

- Workspace package names are scoped: `@nimantran/web`, `@nimantran/api`, `@nimantran/contracts`, `@nimantran/manifest`, `@nimantran/db`, `@nimantran/config`, `@nimantran/ui`.
- Import across packages by package name, never by relative path that escapes the package (`../../packages/...` is forbidden — lint-enforced).
- Each package has an explicit `exports` map in its `package.json`; deep imports into another package's internals are not allowed.

## File & directory naming

| Thing                          | Convention                                                        | Example                                     |
| ------------------------------ | ----------------------------------------------------------------- | ------------------------------------------- |
| Directories                    | `kebab-case`                                                      | `guest-list/`, `render-pipeline/`           |
| React components & their files | `PascalCase.tsx`                                                  | `GuestTable.tsx`                            |
| Hooks                          | `camelCase` starting `use`                                        | `useGuestList.ts`                           |
| Non-component TS modules       | `kebab-case.ts`                                                   | `map-columns.ts`                            |
| NestJS files                   | `kebab-case.<role>.ts`                                            | `projects.service.ts`, `projects.router.ts` |
| Drizzle tables                 | `kebab-case.ts`, table consts `camelCase`, db tables `snake_case` | see [05](./05-database-drizzle.md)          |
| Tests                          | mirror source + `.test.ts` / `.spec.ts`                           | `map-columns.test.ts`                       |
| Zod schemas                    | `<name>.schema.ts`, exported as `xSchema`                         | `guest.schema.ts`                           |
| Barrels                        | `index.ts` only at a package's public boundary                    | —                                           |

- **One primary export per file**; the file is named after it.
- **No `utils.ts` dumping grounds.** Name modules by what they do (`format-honorific.ts`, not `helpers.ts`).

## Environment variables

- All env access goes through a **validated config** (`packages/config` Zod schema parsed once at startup). Never read `process.env.X` directly in feature code.
- Names are `SCREAMING_SNAKE_CASE`, prefixed by domain: `DATABASE_URL`, `REDIS_URL`, `MINIO_ENDPOINT`, `AUTH_SECRET`.
- `.env.example` is committed and kept exhaustive; real `.env*` files are git-ignored. A missing/invalid required var must **fail fast at boot**, not at first use.

## Scripts (consistent across every package)

Each package exposes the same script names so `turbo run <x>` works uniformly:

- `dev` — run in watch mode
- `build` — production build
- `lint` — ESLint (zero warnings allowed in CI)
- `typecheck` — `tsc --noEmit`
- `test` — unit/integration tests
- `format` — Prettier write (check-only variant in CI)

Local dependency services come up with one command: `pnpm services:up` (wraps `docker compose -f infra/docker/docker-compose.yml up -d`).

## Formatting & linting

- **Prettier** owns formatting; never hand-format or argue with it. Config lives in `packages/config` and is referenced, not copied.
- **ESLint** (flat config) extends the shared `packages/config` rules: `@typescript-eslint`, import-order, no-relative-cross-package, React/Next plugins in `web`. **CI fails on any warning.**
- Pre-commit hook (`husky` + `lint-staged`) runs Prettier + ESLint + typecheck on staged files. Hooks are never bypassed (`--no-verify`) without explicit reviewer sign-off.

## Dependency hygiene

- Add a dependency to the **package that uses it**, not the root. Root holds only repo-wide dev tooling (turbo, prettier, husky).
- **Pin exact versions for everything** (no `^`/`~` ranges) and commit `pnpm-lock.yaml`; stay on **latest stable** via automated updates. Full policy — including the render-dep carve-out that protects reproducible output — is in [09 — Dependency Management](./09-dependency-management.md).
- Prefer the standard library and existing deps before adding a new one; justify new runtime deps in the PR description.
