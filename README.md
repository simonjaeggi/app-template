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

No sign-in provider needed locally either: without `OIDC_*` you sign in with a 6-digit code, printed in the dev
server's console together with a link that signs you in. Set `OIDC_*` to try single sign-on.

## Sign-in

`@bottomstearablesesameremover/auth`: single sign-on through ZITADEL in production (the only way in there), emailed
codes in development. Every route under `/api` needs a session, apart from `/api/session` and Better Auth's
`/api/auth/*`; `/api/v1` needs a ZITADEL access token instead (`Authorization: Bearer`), apart from its spec and docs.
Notes belong to their author: Postgres itself shows nobody else's (row-level security, `asUser()` in `db/client.ts`).

In ZITADEL, per app: a project, and in it a web app with auth method "Code"; redirect URI
`<site>/api/auth/callback/zitadel` and post-logout URI `<site>/` for each address the app is reached at. Then set
`OIDC_ISSUER`, `OIDC_CLIENT_ID`, `OIDC_CLIENT_SECRET`, `BETTER_AUTH_SECRET` and, for the public API, `API_AUDIENCE`
(the project id). Other apps call v1 with a token they request with the scope
`urn:zitadel:iam:org:project:id:<project id>:aud`.

## Layout

```
src/server/
  app.ts                     the Hono app: /api/auth (sign-in), /api (internal, signed in), /api/v1 (public, token)
  env.ts                     environment variables, checked at startup
  main.ts                    Node server (dev, `pnpm start`, Docker); vercel.ts: the Vercel Function
  db/schema.ts, db/client.ts Drizzle schema (with Better Auth's tables); connection and asUser() (the db package)
  lib/router.ts              createRouter() for this app (api-kit's, with AppEnv)
  features/<feature>/
    schemas.ts               zod schemas for request and response: the contract
    routes.ts                internal routes: validate → service → answer
    v1.ts                    public routes, if the feature has any
    service.ts               business logic and database access
    logic.ts                 pure functions, unit-tested
src/client/
  routes/                    TanStack Router file routes (routeTree.gen.ts is generated, committed)
  features/<feature>/        pages, components, query hooks (features/session: login page, sign-out)
  components/ui/             shadcn components (`pnpm dlx shadcn@latest add <name>`), ours to edit
  lib/api.ts                 typed client, from the server's route definitions
  lib/auth.ts                Better Auth's client, for signing in and out
drizzle/                     migrations (generated, committed)
openapi/v1.json              the public spec (generated, committed, checked in CI)
test/                        Vitest; each test gets a fresh in-memory database
```

## Adding a feature

1. `src/server/features/<feature>/`: schemas, service, routes (and `v1.ts` for public routes). Mount them in `app.ts`.
2. Tables in `db/schema.ts`, then `pnpm db:generate` (writes a migration; commit it). Per-user tables get a `userId`
   and `ownRows(t.userId)`, their queries run in `asUser()`, and a migration adds the table to the role:
   `rlsRoleSql()` (see `drizzle/0001_rls_role.sql`).
3. Pages in `src/client/routes/` and `src/client/features/<feature>/`, data through TanStack Query and `api`.
4. Tests in `test/`. If v1 changed: `pnpm openapi:export` and commit the spec.

## Rules

- Every route declares request **and** response schemas (`createRoute`); the spec is generated from them.
- Only `/api/v1` is a public contract. Breaking it needs `/api/v2`; CI's oasdiff check fails otherwise.
- Errors always answer `{ error, issues? }`; `error` is written for people.
- Migrations run on deploy (`build:vercel`), never on a request. Never edit an applied migration.
- Colours only as tokens (`bg-background`, `text-muted-foreground`, `border-border`, `bg-field`, …), never hex.

## Scripts

| Script                                          | What it does                                                                  |
| ----------------------------------------------- | ----------------------------------------------------------------------------- |
| `pnpm dev`                                      | API (restarts on change) + Vite (hot reload, proxies /api)                    |
| `pnpm build`                                    | Pages → `dist/client`, server → `dist/server` (self-contained bundles)        |
| `pnpm start`                                    | Production server: API and pages (database and sign-in settings required)     |
| `pnpm build:vercel`                             | Migrate, build, and write `.vercel/output` (used as the Vercel build command) |
| `pnpm typecheck` / `lint` / `test`              | Checks; CI runs all of them                                                   |
| `pnpm openapi:export`                           | Write `openapi/v1.json`                                                       |
| `pnpm db:generate` / `db:migrate` / `db:studio` | Drizzle Kit                                                                   |

## Deploying

**Vercel:** import the repo; `vercel.json` sets the build. Add Neon from the Marketplace for `DATABASE_URL`.
Only `main` deploys: Neon's variables also reach previews, whose build would migrate the live database. To get previews,
give them a database of their own first, then change `git.deploymentEnabled`.

**Anywhere else:** `pnpm build && pnpm start` with `DATABASE_URL`, the sign-in settings and `PORT`; run
`pnpm db:migrate` before starting a new version.
