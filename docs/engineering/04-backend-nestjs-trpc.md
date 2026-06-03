# 04 — Backend (NestJS + tRPC, validation, errors, auth & guest mode)

Back to [index](./README.md). Applies to `apps/api`.

## Module structure

Organize by **feature module**, not by technical layer. Each module is self-contained.

```
apps/api/src/
├─ modules/
│  ├─ projects/
│  │  ├─ projects.module.ts
│  │  ├─ projects.service.ts      # business logic (framework-agnostic where possible)
│  │  ├─ projects.router.ts       # tRPC procedures (thin)
│  │  ├─ projects.repository.ts   # DB access via Drizzle (see 05)
│  │  └─ (schemas)                # shared Zod input/output live in @nimantran/contracts
│  ├─ guests/ · templates/ · batches/ · auth/ · storage/ …
├─ trpc/                          # root router assembly, context, procedures, middleware
├─ common/                        # cross-cutting: errors, guards, interceptors, logger
├─ config/                        # validated env (Zod), DI config provider
└─ main.ts
```

**Rules**

- **Routers are thin.** A tRPC procedure validates input, calls a service, maps the result. **No business logic, no DB calls in routers.**
- **Services own logic** and are unit-testable; they depend on repositories (DB) and other services via DI, never on the HTTP/tRPC layer.
- **Repositories own DB access** (Drizzle queries). Services never write SQL/Drizzle queries inline. See [05](./05-database-drizzle.md).
- The API **owns no rendering** ([PRODUCT_SCOPE §10](../../PRODUCT_SCOPE.md)). It enqueues jobs and reads status; rendering lives in `apps/worker` ([06](./06-workers-queue-render.md)).

## tRPC conventions

- **Integration:** tRPC is mounted as a standalone `@trpc/server` adapter on Nest's Express instance in `main.ts` — **not** via `nestjs-trpc`, which lags Nest's major version (it would force a Nest downgrade, against our latest-stable policy). This keeps Nest and tRPC both current.
- **One router per feature module**, assembled into the root `appRouter` by a thin factory (`trpc/app-router.ts`) that receives the Nest-resolved services. The inferred `AppRouter` type is exported from the **server** (`@nimantran/api/trpc`) and imported **type-only** by the web client. `@nimantran/contracts` holds shared Zod input/output schemas and never depends on the server (no cycle).
- Procedure naming: verbs for the action — `list`, `byId`, `create`, `update`, `delete`, `enqueueBatch`, `previewGuest`. Group under the feature namespace (`projects.list`, `guests.import`).
- Use the right procedure type: `query` for reads, `mutation` for writes. Reads never mutate.
- **Input and output are Zod schemas** declared in `*.schema.ts` and shared via `@nimantran/contracts`. Never accept an unparsed `any`/`unknown` into a procedure.
- Define **base procedures** once in `trpc/`: `publicProcedure`, `guestProcedure` (anonymous session allowed), `protectedProcedure` (signed-in required). Build feature procedures from these — never re-implement auth checks per procedure.

## Validation

- **Every boundary is parsed with Zod**: tRPC inputs, file-upload metadata, queue payloads, webhook bodies, and env vars.
- Schemas are the source of truth for types: `type CreateProjectInput = z.infer<typeof createProjectSchema>`. Don't hand-write a parallel interface.
- Validate **semantics**, not just shape: e.g. a card's fields must reference keys that exist; mm coordinates must fall within card+bleed bounds. Cross-field rules go in the schema via `.refine()`/`.superRefine()`.
- Reject unknown keys (`.strict()`) on external input so typos and injected fields fail loudly.

## Error handling

- Define **typed domain errors** in `common/errors` (e.g. `NotFoundError`, `ForbiddenError`, `GuestLimitExceededError`, `ValidationError`). Services throw these.
- A single tRPC **error-formatter / interceptor** maps domain errors → `TRPCError` codes (`NOT_FOUND`, `FORBIDDEN`, `BAD_REQUEST`, `TOO_MANY_REQUESTS`, `INTERNAL_SERVER_ERROR`). Map in one place; don't construct `TRPCError` ad-hoc in services.
- **Never leak internals** (stack traces, SQL, file paths) to clients. Log full detail server-side with a correlation id; return a safe message + code.
- Expected failures are typed and surfaced to the UI; unexpected ones are logged at `error` and return `INTERNAL_SERVER_ERROR`.

## Auth & guest mode

Auth uses **Better Auth / Auth.js** ([PRODUCT_SCOPE §9](../../PRODUCT_SCOPE.md)). Two identities reach the API:

- **Guest session** — anonymous, session-scoped. Allowed on `guestProcedure`. Backed by a session-scoped (ephemeral) Project with no `userId`.
- **Signed-in user** — full access on `protectedProcedure`.

**Rules**

- **Feature gating is enforced server-side**, always. The client disabling a button is UX, never the boundary ([03](./03-frontend-nextjs.md)). Guest limits (capped import size, watermarked/capped batch, no `wa.me`, no persistence — [PRODUCT_SCOPE §5](../../PRODUCT_SCOPE.md)) are checked in the service before the action runs.
- Put the gate in **one place per concern** (a `guestLimits` policy module + a guard/middleware), not duplicated across procedures. Throw `GuestLimitExceededError` → `TOO_MANY_REQUESTS`/`FORBIDDEN`.
- **Every data access is ownership-scoped.** Repositories filter by the caller's identity (userId or guest session id); never trust an id from the client to belong to the caller — verify it.
- **Sign-in promotion**: promoting a guest Project to an owned one is a single transactional service operation (assign `userId`, lift caps, mark persistent). It must be idempotent.
- Watermarking of guest output is applied in the render pipeline ([06](./06-workers-queue-render.md)) based on a flag set by the API, not decided in the worker.

## Cross-cutting

- **Logging:** structured (JSON) via a single logger; include a request/correlation id propagated into enqueued jobs so a render can be traced end-to-end. No `console.log` in committed code.
- **DI everywhere:** no `new Service()` inside another service; constructor injection only. This keeps everything mockable for tests ([07](./07-testing-qa.md)).
- **No controllers unless required:** tRPC routers replace REST controllers; add a Nest controller only for non-tRPC needs (health check, auth callback, file streaming).
- **Transactions:** multi-write operations run in a single Drizzle transaction in the repository/service; partial writes are not acceptable. See [05](./05-database-drizzle.md).
