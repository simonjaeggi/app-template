# app-template

Starting point for every new app: Vite + React SPA with TanStack Router and Query, a Hono API with zod-openapi,
Drizzle on Postgres, Tailwind 4, Vitest and Biome. How the stack was chosen: `STACK-DECISIONS.md` in
[simonjaeggi/platform](https://github.com/simonjaeggi/platform).

## New app

On GitHub: **Use this template**, then in the new repo:

- Rename it in `package.json` and `index.html`, and replace this README.
- Delete `LICENSE`: it's the template's (MIT-0, so copies need no notice). Without a license file the app is all
  rights reserved; add one only if you mean to open-source it.
- On Renovate's settings, add the repo to the repositories it may access.

## Start

```bash
pnpm install
pnpm dev          # http://localhost:5173, API docs at /api/v1/docs
```

No database needed locally: without `DATABASE_URL` the server uses PGlite (an in-process Postgres in `.data/`). Set
`DATABASE_URL` (see `.env.example`) to use a real one.

## Layout

```
src/server/
  app.ts                     the Hono app: /api (internal) and /api/v1 (public) routers, spec, docs
  env.ts                     environment variables, checked at startup
  main.ts                    Node server (dev, `pnpm start`, Docker); vercel.ts: the Vercel Function
  db/schema.ts, db/client.ts Drizzle schema; database connection (the db package: pg, or PGlite in development and tests)
  lib/router.ts              createRouter() for this app (api-kit's, with AppEnv)
  features/<feature>/
    schemas.ts               zod schemas for request and response: the contract
    routes.ts                internal routes: validate → service → answer
    v1.ts                    public routes, if the feature has any
    service.ts               business logic and database access
    logic.ts                 pure functions, unit-tested
src/client/
  routes/                    TanStack Router file routes (routeTree.gen.ts is generated, committed)
  features/<feature>/        pages, components, query hooks
  lib/api.ts                 typed client, from the server's route definitions
drizzle/                     migrations (generated, committed)
openapi/v1.json              the public spec (generated, committed, checked in CI)
test/                        Vitest; each test gets a fresh in-memory database
```

## Adding a feature

1. `src/server/features/<feature>/`: schemas, service, routes (and `v1.ts` for public routes). Mount them in `app.ts`.
2. Tables in `db/schema.ts`, then `pnpm db:generate` (writes a migration; commit it).
3. Pages in `src/client/routes/` and `src/client/features/<feature>/`, data through TanStack Query and `api`.
4. Tests in `test/`. If v1 changed: `pnpm openapi:export` and commit the spec.

## Rules

- Every route declares request **and** response schemas (`createRoute`); the spec is generated from them.
- Only `/api/v1` is a public contract. Breaking it needs `/api/v2`; CI's oasdiff check fails otherwise.
- Errors always answer `{ error, issues? }`; `error` is written for people.
- Migrations run on deploy (`build:vercel`), never on a request. Never edit an applied migration.
- Colours only as tokens (`bg-bg`, `text-ink`, `border-line`, …), never hex in components.

## Scripts

| Script                                          | What it does                                                                  |
| ----------------------------------------------- | ----------------------------------------------------------------------------- |
| `pnpm dev`                                      | API (restarts on change) + Vite (hot reload, proxies /api)                    |
| `pnpm build`                                    | Pages → `dist/client`, server → `dist/server` (self-contained bundles)        |
| `pnpm start`                                    | Production server: API and pages (`DATABASE_URL` required)                    |
| `pnpm build:vercel`                             | Migrate, build, and write `.vercel/output` (used as the Vercel build command) |
| `pnpm typecheck` / `lint` / `test`              | Checks; CI runs all of them                                                   |
| `pnpm openapi:export`                           | Write `openapi/v1.json`                                                       |
| `pnpm db:generate` / `db:migrate` / `db:studio` | Drizzle Kit                                                                   |

## Deploying

**Vercel:** import the repo; `vercel.json` sets the build. Add Neon from the Marketplace for `DATABASE_URL` (each
preview gets its own database branch, so migrations on previews never touch production).

**Anywhere else:** `pnpm build && pnpm start` with `DATABASE_URL` and `PORT`; run `pnpm db:migrate` before starting a
new version.

## Not here yet

Sign-in (`@bottomstearablesesameremover/auth`), the shared components (`ui`) and Design's tokens (`tokens`) come with
the next platform packages. Until then the tokens in `src/client/styles.css` are neutral placeholders.
