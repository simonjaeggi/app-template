# Working on this repo

Read README.md first: layout, how to add a feature, scripts.

- **Contract first.** Every API route is a `createRoute` with zod schemas for its request and every response, in
  `src/server/features/<feature>/schemas.ts`. Never write a route with plain `app.get` or read `c.req.json()` unvalidated.
  Touching a route without schemas means adding them.
- **Versioning.** Only routes under `/api/v1` are public and versioned; internal routes (`/api/...`, used by this app's
  pages) are not. Only breaking changes get a new version. After changing v1: `pnpm openapi:export`, commit the spec.
- **Layers.** Routes stay thin (validate → service → answer). Business logic and Drizzle queries live in `service.ts`;
  pure logic in `logic.ts` with a test. Routes never build SQL; services never know about HTTP.
- **Errors** answer `{ error, issues? }` (`ErrorSchema` and `errorResponse` from `@bottomstearablesesameremover/api-kit`);
  `error` is a sentence people read. Route helpers (`jsonBody`, `jsonContent`, `idParams`, `line`, `day`, `rateLimit`, …)
  come from api-kit too: use them before writing your own.
- **Database.** Change `src/server/db/schema.ts`, then `pnpm db:generate`; commit the migration. Never edit an applied one.
  Removable content gets `deletedAt: softDeleteColumn()` (soft delete): read with `notDeleted()`, remove with
  `softDelete()`, all from `@bottomstearablesesameremover/db`. Per-user data: `ownRows()` + `withUser()` from there too.
- **Client.** Data through TanStack Query with the typed `api` client (`src/client/lib/api.ts`); no raw `fetch` to our
  own API. Pages are TanStack Router file routes in `src/client/routes/`.
- **Styling.** Tailwind with the token classes from `@bottomstearablesesameremover/tokens` (`bg-bg`, `text-ink`,
  `text-muted`, `border-line`, `bg-field`, `text-red`, `bg-purple`, …); no hex colours. Colours change in Design, not here.
- **Imports** keep their `.ts`/`.tsx` extension (Node runs the server's TypeScript directly).
- Before pushing: `pnpm typecheck`, `pnpm lint`, `pnpm test` and `pnpm build` must pass (CI runs the same).
