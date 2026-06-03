# 08 — Git, Commits, PRs & CI

Back to [index](./README.md).

## Branching

- `main` is always releasable and protected; no direct pushes.
- Branch per change: `<type>/<short-kebab-summary>` — `feat/guest-mode-caps`, `fix/cmyk-profile-fallback`, `chore/turbo-cache`. Types match the commit types below.
- Keep branches short-lived and focused; rebase on `main` rather than long-running divergence.

## Commits (Conventional Commits)

Format: `<type>(<scope>): <summary>` — imperative mood, ≤ ~72 chars.

- **Types:** `feat`, `fix`, `refactor`, `perf`, `test`, `docs`, `chore`, `build`, `ci`.
- **Scope** is the package/feature: `feat(editor): …`, `fix(worker): …`, `feat(api/guests): …`.
- Body explains **why**, not what; reference issues. Breaking changes use `!` and a `BREAKING CHANGE:` footer.
- Commits are **atomic** — one logical change, green on their own. Don't mix a refactor with a feature.
- A change that introduces a new pattern **updates the relevant standards doc in the same commit/PR**.

## Pull requests

- **Small and single-purpose.** A reviewer should hold the whole change in their head.
- PR description covers: what & why, how to test, screenshots for UI, and any standards-doc changes. Link the scope section it implements (e.g. "implements PRODUCT_SCOPE §5 import").
- **All CI gates green before review is requested**, not after.
- At least one approving review; the author never self-merges around a failing gate.
- Prefer **squash merge** to keep `main` history one-commit-per-PR and clean.
- Never merge with unresolved review threads or a red pipeline.

## CI gates (must pass to merge)

Run via Turborepo, on affected packages, in this spirit:

1. `typecheck` — `tsc --noEmit`, zero errors.
2. `lint` — ESLint + Prettier check, **zero warnings**.
3. `test` — unit + integration (Testcontainers).
4. **Product gates** — golden-file shaping, editor↔render pixel-diff, print-readiness assertions, idempotency/restart, guest-limit enforcement ([07](./07-testing-qa.md)).
5. **Migration check** — generated Drizzle migrations match schema against a fresh DB ([05](./05-database-drizzle.md)).
6. `build` — every app/package builds.

- Render/E2E gates run in the **same container image** used for production rendering ([06](./06-workers-queue-render.md)).
- CI is the source of truth; a green local run is necessary but not sufficient. Don't disable a gate to land a change — fix the cause or get explicit reviewer sign-off recorded in the PR.

## Hooks & secrets

- Pre-commit (`husky` + `lint-staged`): format + lint + typecheck staged files. **Never** bypass with `--no-verify` without reviewer sign-off.
- No secrets in git — ever. `.env*` is ignored; `.env.example` is the contract ([01](./01-monorepo-and-tooling.md)). A leaked secret is rotated, not just removed.
- Commit `pnpm-lock.yaml`; dependency changes are reviewed like code.

## Versioning artifacts that affect output

Because reproducible rendering is a product requirement, bumping any of these is a deliberate, reviewed PR that **re-blesses the golden files**: Playwright/Chromium, Ghostscript, the ICC profile, or the bundled Noto fonts ([06](./06-workers-queue-render.md), [07](./07-testing-qa.md)). Never auto-merge such bumps. This is the render carve-out in the dependency-currency policy — see [09 — Dependency Management](./09-dependency-management.md). Everything **else** stays on latest stable automatically via Renovate, gated by these CI gates.
