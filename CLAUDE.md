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
  `softDelete()`, all from `@bottomstearablesesameremover/db`.
- **Per-user data.** A table people own gets `userId` and `ownRows(t.userId)`; every query on it runs inside
  `asUser(db, userId, tx => …)` (`db/client.ts`) and also filters by `userId`. New such tables need a migration with
  `rlsRoleSql("app_rls", [...])`. Never query them outside `asUser()`.
- **Sign-in.** Internal routes are signed-in only by default (`app.ts`); handlers get the user with
  `signedIn(c.var.user)`. Public v1 routes get `c.var.caller` (from the bearer token) and declare
  `security: [{ bearer: [] }]` and a 401. Don't add open routes without a reason in `app.ts`'s `OPEN`.
- **Client.** Data through TanStack Query with the typed `api` client (`src/client/lib/api.ts`); no raw `fetch` to our
  own API. Pages are TanStack Router file routes in `src/client/routes/`.
- **Styling.** Tailwind with the colours from `@bottomstearablesesameremover/tokens`: shadcn's names (`bg-background`,
  `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`, `text-destructive`) or the palette's
  (`bg-field`, `text-red`, `bg-purple`, …); never hex, and no `text-muted` for grey text (it's shadcn's muted
  background). Colours, fonts and radii change in Design or tokens, not here.
- **Components.** shadcn, copied into `src/client/components/ui/` with `pnpm dlx shadcn@latest add <name>` and edited
  freely there. Use them before writing a control by hand.
- **Imports** keep their `.ts`/`.tsx` extension (Node runs the server's TypeScript directly).
- Before pushing: `pnpm typecheck`, `pnpm lint`, `pnpm test` and `pnpm build` must pass (CI runs the same).
