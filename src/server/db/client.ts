import { type Db as AnyDb, openDb as open, openPglite as pglite } from "@bottomstearablesesameremover/db";
import type { Env } from "../env.ts";
import * as schema from "./schema.ts";

/** This app's database: node-postgres in production, PGlite in development and tests (see the db package). */
export type Db = AnyDb<typeof schema>;

/** With DATABASE_URL: a small Postgres pool. Without it (development only): PGlite in .data/, migrated on start. */
export const openDb = (env: Env): Promise<Db> => open({ url: env.DATABASE_URL, schema });

/** In-memory PGlite with all migrations applied, for tests. */
export const openPglite = (): Promise<Db> => pglite({ schema, migrationsFolder: "drizzle" });
