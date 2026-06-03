# Nimantran

Personalized invitation generator — India-first batch PDF generation (local-development phase).

- **Product:** see [PRODUCT_SCOPE.md](./PRODUCT_SCOPE.md).
- **How we build (binding standards):** see [docs/engineering/](./docs/engineering/README.md) and [CLAUDE.md](./CLAUDE.md).

## Quick start (run inside WSL / Linux)

```bash
corepack enable                 # activates the pinned pnpm
pnpm install                    # install all workspaces
pnpm services:up                # start Postgres, Redis, MinIO (Docker)
pnpm dev                        # run apps in watch mode
pnpm typecheck && pnpm lint     # checks
```

## Monorepo layout

```
apps/{web,api,worker}   ·   packages/{config,manifest,contracts,db,ui}
infra/docker            ·   docs/engineering
```

See [docs/engineering/01-monorepo-and-tooling.md](./docs/engineering/01-monorepo-and-tooling.md) for the full layout and conventions.
