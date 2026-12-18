import {
  type Db as AnyDb,
  openDb as open,
  openPglite as pglite,
  type Tx,
  withUser,
} from "@bottomstearablesesameremover/db";
import type { Env } from "../env.ts";
import * as schema from "./schema.ts";

/** This app's database: node-postgres in production, PGlite in development and tests (see the db package). */
export type Db = AnyDb<typeof schema>;

/** With DATABASE_URL: a small Postgres pool. Without it (development only): PGlite in .data/, migrated on start. */
export const openDb = (env: Env): Promise<Db> => open({ url: env.DATABASE_URL, schema });

/** In-memory PGlite with all migrations applied, for tests. */
export const openPglite = (): Promise<Db> => pglite({ schema, migrationsFolder: "drizzle" });

/** The role row-level security applies to (created in drizzle/0001_rls_role.sql). */
export const RLS_ROLE = "app_rls";

/**
 * Runs `fn` as this user: one transaction in which Postgres only shows and accepts their own rows (ownRows in
 * schema.ts). Every query on per-user data goes through here. Filter by user in the query as well: two layers.
 */
export const asUser = <T>(db: Db, userId: string, fn: (tx: Tx<typeof schema>) => Promise<T>): Promise<T> =>
  withUser(db, userId, fn, { role: RLS_ROLE });
