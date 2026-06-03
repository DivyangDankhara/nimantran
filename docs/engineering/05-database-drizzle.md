# 05 — Database (PostgreSQL + Drizzle) & Object Storage

Back to [index](./README.md). Schema and access live in `@nimantran/db`; storage rules cover MinIO.

## Where things live

```
packages/db/
├─ schema/
│  ├─ users.ts · projects.ts · templates.ts · cards.ts · template-fields.ts
│  ├─ guests.ts · batches.ts · render-jobs.ts · generated-files.ts
│  └─ index.ts                 # re-export all tables + relations
├─ migrations/                 # generated SQL migrations (committed)
├─ client.ts                   # typed Drizzle client factory
└─ types.ts                    # inferred row/insert types
```

The data model maps to [PRODUCT_SCOPE §11](../../PRODUCT_SCOPE.md): `User` (optional in guest mode) → `Project` → `Template` → ordered `Card`s → `TemplateField`s; `Guest` (with honorific columns + per-card inclusion flags); `Batch` → `RenderJob`; `GeneratedFile`.

## Naming

| Element             | Convention                                                         | Example                                               |
| ------------------- | ------------------------------------------------------------------ | ----------------------------------------------------- | -------- | ------- |
| DB tables/columns   | `snake_case`, tables **plural**                                    | `render_jobs`, `created_at`                           |
| Drizzle table const | `camelCase`, plural                                                | `export const renderJobs = pgTable("render_jobs", …)` |
| Primary key         | `id`, UUID v7 (sortable)                                           | `id uuid primary key`                                 |
| Foreign key column  | `<singular>_id`                                                    | `project_id`, `card_id`                               |
| Timestamps          | `created_at`, `updated_at` (tz-aware), `deleted_at` if soft-delete | —                                                     |
| Booleans            | positive `is_`/`has_`                                              | `is_persistent`, `has_watermark`                      |
| Enums               | Postgres enum, `snake_case` values                                 | `render_status` = `pending                            | rendered | failed` |

- Inferred types (`InferSelectModel`/`InferInsertModel`) are the source of row types — re-exported from `types.ts`. Don't hand-write row interfaces.

## Schema rules

- **Every FK has a real constraint** and an explicit `onDelete` policy (usually `cascade` within an aggregate, `restrict` across aggregates). No orphan rows.
- **Index every FK and every column you filter/sort on** (e.g. `render_jobs(batch_id, status)`, `guests(project_id)`). Add indexes with the migration that introduces the query, not later.
- **Money/measurement units are explicit and integer where possible** — store physical dimensions in a fixed unit (mm or micrometres) consistent with `@nimantran/manifest`; never ambiguous floats.
- **Ownership columns are non-negotiable:** `projects.user_id` is nullable (guest mode) but a query path must always scope by owner or guest-session id ([04](./04-backend-nestjs-trpc.md)).
- `created_at`/`updated_at` on every table; `updated_at` maintained by the app or a trigger, consistently.

## JSONB

The card layout manifest and per-guest field values are JSONB.

- **JSONB is always backed by a Zod schema** from `@nimantran/manifest` / the feature schema. Read = parse-then-use; write = validate-then-store. Never treat JSONB as free-form `any`.
- Don't put in JSONB anything you need to **query, join, or index relationally** — those become real columns (e.g. guest `language`, `gender` are columns, not buried in the values blob).
- Version embedded documents (`manifestVersion`) so migrations can transform old blobs deterministically.

## Migrations

- **All schema changes go through Drizzle Kit migrations**, committed to `migrations/`. Never edit the DB by hand or rely on `push` against shared/CI databases.
- One migration per logical change, with a descriptive name. Migrations are **forward-only and reviewed**; data backfills are explicit and idempotent.
- A migration must be safe to run on a non-empty DB: add columns nullable or with defaults, backfill, then tighten — don't break existing rows.
- CI runs migrations against a fresh Postgres and fails if the schema and generated migrations are out of sync.

## Access pattern

- **Repository layer owns all Drizzle queries** ([04](./04-backend-nestjs-trpc.md)); services call repositories. No Drizzle calls in routers or components.
- Select **explicit columns**, not `select *`, for anything crossing a boundary.
- **Transactions** wrap multi-statement writes (e.g. create batch + N render jobs). Use `db.transaction(...)`; never issue dependent writes outside a transaction.
- Avoid N+1: load related data with joins or batched `inArray` queries, not per-row lookups in a loop.
- Idempotency keys (e.g. `render_jobs.idempotency_key`) have a **unique constraint**; rely on the DB to enforce uniqueness, don't check-then-insert in app code (race-prone).

## Object storage (MinIO)

- Access MinIO only through a **storage service** (`modules/storage` / a `@nimantran/db` sibling), never the SDK scattered around.
- **DB stores references, not blobs:** `generated_files` holds bucket + object key + content type + checksum; the bytes live in MinIO.
- Key layout is deterministic and ownership-scoped: `projects/{projectId}/batches/{batchId}/{guestId}.pdf`, `…/zips/{batchId}.zip`. Guest/ephemeral output uses a `guest/` prefix with a TTL/lifecycle rule.
- Generate **time-limited presigned URLs** for client downloads; never expose bucket credentials or permanent public URLs.
- Large artifacts (ZIPs) are **streamed** to/from MinIO ([06](./06-workers-queue-render.md)), never fully buffered.
