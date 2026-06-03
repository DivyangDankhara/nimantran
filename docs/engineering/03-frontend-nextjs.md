# 03 — Frontend (Next.js, Tailwind/shadcn, TanStack Query, Zustand, Konva)

Back to [index](./README.md). Applies to `apps/web`.

## App Router structure

Use the **App Router** (`app/`). Co-locate by feature.

```
apps/web/
├─ app/
│  ├─ (marketing)/                # public/guest-reachable group
│  ├─ (app)/                      # signed-in + guest-session app shell
│  │  ├─ projects/
│  │  │  ├─ page.tsx              # dashboard (list)
│  │  │  └─ [projectId]/
│  │  │     ├─ page.tsx           # project overview
│  │  │     ├─ editor/page.tsx    # template/card editor
│  │  │     ├─ guests/page.tsx    # guest list + import
│  │  │     └─ batches/[batchId]/page.tsx
│  │  └─ layout.tsx
│  ├─ api/                        # only route handlers that MUST live in Next (e.g. auth, tRPC link)
│  ├─ layout.tsx · error.tsx · not-found.tsx · loading.tsx
├─ src/
│  ├─ features/<feature>/         # feature-scoped components, hooks, queries
│  ├─ components/                 # cross-feature reusable components (app-specific)
│  ├─ lib/                        # client setup: trpc client, query client, utils
│  └─ stores/                     # Zustand stores
```

**Rules**

- **Route folders only contain routing concerns** (`page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`). Real UI lives in `src/features/*` and is imported in.
- **Server Components by default.** Add `"use client"` only when you need interactivity, browser APIs, or a client hook — and push it to the smallest leaf possible.
- Co-locate a feature's components, hooks, and query definitions under `src/features/<feature>/`. Shared shadcn primitives live in `@nimantran/ui`.

## Routing conventions

- URLs are `kebab-case`; route params are `camelCase` (`[projectId]`, `[batchId]`).
- IDs in the URL, never opaque indexes. Resolve data from the ID.
- Use route groups `(group)` to separate the marketing/guest surface from the app shell without affecting the URL.
- Loading and error UI are **per-segment** (`loading.tsx`, `error.tsx`), not a single global spinner.

## Data fetching — TanStack Query + tRPC

- **All server data goes through tRPC + TanStack Query.** No raw `fetch` to our API, no ad-hoc `useEffect` fetching.
- Query keys are **structured and centralized per feature** (`queryKeys.ts`), never inline string arrays scattered across components:
  ```ts
  export const guestKeys = {
    all: ["guests"] as const,
    list: (projectId: string) => [...guestKeys.all, "list", projectId] as const,
  };
  ```
- Mutations invalidate the **narrowest** relevant key on success. Use optimistic updates only where the UX clearly needs it, always with rollback.
- Server-fetchable data should be **prefetched in a Server Component** and hydrated where it improves first paint. Client components read from the cache.
- Never store server data in Zustand. (See state ownership below.)

## State ownership

| Kind of state                                               | Owner                          |
| ----------------------------------------------------------- | ------------------------------ |
| Server/remote data                                          | TanStack Query cache           |
| URL-derivable state (current project, tab, selected guest)  | the URL / route params         |
| Ephemeral local UI (open/closed, hover, form draft)         | component `useState`           |
| Cross-component client state (editor tool, selection, zoom) | Zustand store in `src/stores/` |

- Zustand stores are **small and sliced by domain** (`useEditorStore`, not a god store). Expose selectors; never subscribe a component to the whole store.
- Derive, don't duplicate: if a value can be computed from existing state, compute it; don't store a copy that can drift.

## Components

- Function components only. Props typed with an explicit `type Props = { … }`; no `React.FC`.
- A component does one thing. Split when it mixes data-loading, layout, and complex interaction.
- **Container/presentational split** for non-trivial features: a thin component does the query/mutation wiring; pure presentational children take data + callbacks (these are trivially testable and storybook-able).
- No business logic in components — move formatting, mapping, and rules into pure functions (`src/features/<f>/lib/`) or shared packages.
- Keys in lists are stable IDs, never array indexes.

## Styling — Tailwind + shadcn/ui

- **Tailwind utilities first.** No bespoke CSS files except global resets/tokens. No inline `style={}` except for genuinely dynamic values (e.g. a Konva-derived position that can't be a class).
- Use the shared Tailwind preset and **design tokens** (colors, spacing, radius, fonts) from `packages/config`; never hardcode hex colors or magic pixel values that a token exists for.
- shadcn/ui components are **vendored into `@nimantran/ui`** and customized there once; apps import them. Don't fork a shadcn component per-app.
- Compose class names with the project's `cn()` helper (clsx + tailwind-merge). Keep conditional classes readable.
- **Indic + RTL safety:** never assume Latin metrics. Use logical properties where relevant, test wrapping with long Gujarati/Hindi strings, and load the correct Noto subset for user-facing content.

## Accessibility & i18n

- Every interactive element is keyboard-reachable and labelled; use shadcn/Radix primitives rather than `div` click handlers.
- All user-facing copy goes through the i18n layer; **no hardcoded display strings**. Content language (per-guest) is distinct from UI language — don't conflate them.
- Color is never the only signal (status uses icon + text too).

## The Konva editor (canvas)

The editor is the highest-risk frontend area because of **editor↔renderer fidelity** ([PRODUCT_SCOPE §10/§14](../../PRODUCT_SCOPE.md)). Rules:

- **The manifest is the single source of truth**, in physical **mm** units (origin top-left, includes card size + bleed) — defined in `@nimantran/manifest`. The Konva canvas is a _view_ over the manifest; it never holds geometry the manifest doesn't.
- Convert mm ⇄ screen px in **one place** (a single transform module). No scattered DPI/scale math in components.
- The **layout/measurement logic is shared with the worker** — extract text fitting, wrapping, and field positioning into `@nimantran/manifest` (or a sibling layout package) so the editor and the headless render run the _same_ code. Do not reimplement layout in CSS for the worker.
- Field **fit policy** (`shrink-to-fit | wrap | clip`, with min size / max lines) is part of the manifest and applied identically in editor preview and render.
- Editor state (selection, active tool, zoom, drag) lives in a Zustand `useEditorStore`; the manifest being edited is the document, persisted via tRPC mutations (debounced autosave is fine, but saves are explicit operations, not silent).
- A CI **pixel-diff** compares an editor-rendered card against the worker render of the same manifest; treat divergence as a bug, not a tolerance to widen casually. See [07](./07-testing-qa.md).

## Guest mode on the client

- The UI reflects guest limits ([PRODUCT_SCOPE §5](../../PRODUCT_SCOPE.md)) by **disabling/explaining** gated actions — but this is UX only; the server enforces the actual limits ([04](./04-backend-nestjs-trpc.md)). Never assume a hidden button is a security boundary.
- Show clear upgrade prompts at gated actions (full ZIP, `wa.me` links, save/persist), and preserve the in-progress guest project so sign-in promotes it without data loss.
