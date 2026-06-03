# 02 — TypeScript Conventions

Back to [index](./README.md). Applies to **every** package.

## Compiler

- `strict: true` is mandatory, plus `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`, `noFallthroughCasesInSwitch`. These live in `packages/config/tsconfig.base.json`; each package extends it.
- `tsc --noEmit` (the `typecheck` script) must pass in CI. A red typecheck blocks merge.
- No `// @ts-ignore`. If suppression is truly unavoidable, use `// @ts-expect-error` **with a one-line reason**, so it fails when the underlying error is fixed.

## `any`, `unknown`, assertions

- **`any` is banned** in committed code (lint error). Use `unknown` and narrow.
- A caught error is `unknown`; narrow before use (`if (err instanceof ZodError)`), never `catch (e: any)`.
- Avoid `as` casts. Acceptable only for: const assertions (`as const`), narrowing after a runtime check you can't express otherwise, or test fixtures. Never use `as` to silence a real type mismatch.
- Cross-boundary data (HTTP, queue payloads, file contents, `JSON.parse`) is `unknown` until **parsed with Zod**. See [04](./04-backend-nestjs-trpc.md).

## Types vs. interfaces, naming

- Use `type` for unions, function types, and mapped/derived types; `interface` for object shapes that may be extended/implemented. Be consistent within a file.
- **No Hungarian prefixes** (`IFoo`, `TFoo`). A type is `Guest`, not `IGuest`.
- Derive, don't duplicate: `type GuestInput = z.infer<typeof guestSchema>`; `type ProjectId = Project["id"]`. A change to the source propagates automatically.
- Prefer `readonly` for data that shouldn't mutate and `as const` for literal config objects.

## Functions & modules

- **Pure functions by default.** Business logic should be testable without a framework, a DB, or the network — push side effects to the edges (services, workers).
- One primary export per module, named after the file ([01](./01-monorepo-and-tooling.md)).
- Prefer **named exports**; default exports only where a framework requires them (Next.js pages/layouts).
- Keep functions small and single-purpose. If a function needs a comment to explain a block, that block usually wants to be its own named function.

## Nullability & errors

- Model "absent" explicitly: return `T | null` (or a discriminated result), not `undefined`-by-omission. Don't use exceptions for normal control flow.
- For operations that can fail in expected ways, prefer a **discriminated result** over throwing:
  ```ts
  type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };
  ```
  Reserve thrown exceptions for truly exceptional/programmer errors. (NestJS/tRPC boundaries translate thrown domain errors to typed responses — see [04](./04-backend-nestjs-trpc.md).)
- Never silently swallow: no empty `catch {}`. Either handle, rethrow, or log-and-rethrow with context.

## Async

- `async/await` only; no raw `.then()` chains in app code.
- Always `await` or explicitly `void` a floating promise (lint-enforced `no-floating-promises`).
- Parallelize independent awaits with `Promise.all`; never serialize calls that don't depend on each other.

## Imports & immutability

- Import order (auto-fixed): node builtins → external → `@nimantran/*` packages → relative. No deep imports into another package's internals.
- Use `import type { … }` for type-only imports so they're erased from the bundle.
- Treat inputs as immutable; don't mutate function arguments. Build new objects/arrays instead.

## Comments & docs

- Comments explain **why**, not **what** the code already says. Delete commented-out code; git remembers it.
- Exported package APIs get a short TSDoc line describing intent and any non-obvious constraint (units, idempotency, ownership).
- Match the surrounding file's comment density and idiom; don't over-annotate trivial code.
