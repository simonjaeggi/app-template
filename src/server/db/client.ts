import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import type { Env } from "../env.ts";
import * as schema from "./schema.ts";

/** Any Drizzle Postgres database: node-postgres in production, PGlite in development and tests. */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

/**
 * Opens the database. With DATABASE_URL: a small node-postgres pool (serverless-friendly). Without it (development
 * only, env.ts refuses that in production): PGlite, an in-process Postgres stored in .data/, migrated on start.
 */
export async function openDb(env: Env): Promise<Db> {
  if (env.DATABASE_URL) {
    const { default: pg } = await import("pg");
    const { drizzle } = await import("drizzle-orm/node-postgres");
    return drizzle(new pg.Pool({ connectionString: env.DATABASE_URL, max: 3 }), { schema, casing: "snake_case" });
  }
  return openPglite(".data/pglite");
}

/** PGlite with all migrations applied. `dataDir` undefined: in memory (tests). */
export async function openPglite(dataDir?: string): Promise<Db> {
  if (dataDir) (await import("node:fs")).mkdirSync(dataDir, { recursive: true }); // PGlite doesn't create parents
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const db = drizzle(new PGlite(dataDir), { schema, casing: "snake_case" });
  await migrate(db, { migrationsFolder: "drizzle" });
  return db;
}
