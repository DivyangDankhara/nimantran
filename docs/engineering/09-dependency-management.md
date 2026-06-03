# 09 — Dependency Management & Version Currency

Back to [index](./README.md).

**Goal:** the app tracks the **latest stable** version of every dependency — without sacrificing reproducible builds or reproducible render output.

## Why this needs a policy

"Always latest" and "reproducible output" pull in opposite directions. We get **both** by:

1. **Adopting** dependencies at their latest stable release,
2. **Pinning** exact versions + committing the lockfile, so any given build is byte-reproducible, and
3. Using an **automated bot** to keep those pins current, **gated by CI**.

The one carve-out is **render-affecting packages**, which update deliberately so we can re-bless the golden files. "Latest stable everywhere, automatically, but render deps move on purpose."

## Principles

- **Default to latest stable.** New deps are added at their newest stable release. No knowingly-old versions; **no pre-release/beta/RC/next tags in `main`**.
- **Pin exact versions.** `package.json` uses exact versions (**no `^`/`~` ranges**); `pnpm-lock.yaml` is committed. Reproducible install = exact pin + lockfile. (Floating ranges give _neither_ currency nor reproducibility — they only move when the lockfile is regenerated.)
- **Stay current via automation, not manual drift.** A bot opens grouped update PRs on a schedule; **CI decides** whether each is safe. Currency is the bot's job; safety is CI's job.
- **Never trade reproducible render output for currency.** See the carve-out below.

## Tooling: Renovate

- **Renovate** is the chosen bot; config lives at [`/renovate.json`](../../renovate.json). (If the repo is hosted GitHub-only, Dependabot is an acceptable fallback with the same policy.)
- It runs on a schedule, groups related updates into single PRs, respects the carve-out, and **auto-merges only the safe classes** (below) — and only when every CI gate is green.
- The Renovate **Dependency Dashboard** issue is the single place to see all pending/blocked updates.

> Note: Renovate activates once the repo is hosted on a Git platform with a `package.json`. The config is committed now so currency is on from day one.

## Update classes & policy

| Class                            | Examples                                                                            | Cadence                          | Auto-merge?                                       |
| -------------------------------- | ----------------------------------------------------------------------------------- | -------------------------------- | ------------------------------------------------- |
| **patch/minor**, non-render deps | next, nestjs, tailwind, drizzle-orm, zod, @tanstack/\*                              | weekly, grouped                  | ✅ if all CI gates green                          |
| **dev tooling**                  | eslint, prettier, vitest, turbo, @types/\*                                          | weekly, grouped                  | ✅ if green                                       |
| **major** of any dep             | framework majors                                                                    | as available, separate PR        | ❌ manual review + migration notes                |
| **render-affecting (carve-out)** | playwright/Chromium, ghostscript wrapper, pdf-lib/qpdf, **Noto fonts**, ICC profile | manual only                      | ❌ deliberate PR that **re-blesses golden files** |
| **Node / pnpm engine**           | `.nvmrc`, `packageManager`                                                          | track latest LTS / latest stable | ❌ manual                                         |
| **security advisories**          | any                                                                                 | immediate, prioritized           | ⏩ expedited review (still gated)                 |

## The render carve-out (why it exists)

Playwright/Chromium (HarfBuzz shaping), Ghostscript (ICC CMYK), pdf-lib/qpdf (PDF geometry), and the bundled Noto fonts **directly determine the output bytes/pixels**. A silent bump can break Gujarati shaping or shift print color — the product's make-or-break ([PRODUCT_SCOPE §14](../../PRODUCT_SCOPE.md), [06](./06-workers-queue-render.md)).

So these are **pinned exactly** and updated **only via a human-reviewed PR** that re-runs and re-blesses the golden-file shaping + print-readiness gates ([07](./07-testing-qa.md), [08](./08-git-ci.md)). Renovate places them in a **non-auto-merge group** with a `needs-golden-rebless` label.

## Adding a new dependency

- Add at **latest stable, exact version**, to the **package that uses it** ([01](./01-monorepo-and-tooling.md)) — not the root.
- Prefer the standard library or an existing dependency first; justify each new runtime dep in the PR ([01](./01-monorepo-and-tooling.md)).
- If it affects render output, it **joins the carve-out group** and gets pinned + labelled.

## Node & pnpm runtimes

- **Node:** pin in `.nvmrc` and `engines` to the **current LTS major**; bump deliberately when a new LTS lands.
- **pnpm:** pin via the `packageManager` field (Corepack); track latest stable, bump deliberately.
- **CI uses the pinned Node/pnpm.** "Works on my machine" with a different version is not a defense.

## Verifying currency

- `pnpm outdated` and the Renovate **Dependency Dashboard** surface any drift at a glance.
- Every bump — automated or manual — passes the full CI gate set (typecheck, lint, test, **product gates**, build) before merge ([07](./07-testing-qa.md), [08](./08-git-ci.md)).

This satisfies "always latest stable" by keeping everything current automatically, while exact pins + the lockfile keep builds reproducible and the carve-out keeps render output trustworthy.
