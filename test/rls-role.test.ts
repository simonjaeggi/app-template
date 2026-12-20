import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { expect, it } from "vitest";
import { asUser, type Db } from "../src/server/db/client.ts";
import * as schema from "../src/server/db/schema.ts";

// The other tests' database runs as a superuser, who may switch to any role. On Neon the app's user is an ordinary
// owner, and may only switch to app_rls if the migrations granted it.
it("lets an ordinary database owner read through row-level security", async () => {
  const pg = new PGlite();
  await pg.exec(`
    create role deployer login createrole;
    grant create on database postgres to deployer;
    grant all on schema public to deployer;
    set session authorization deployer;
  `);
  const db = drizzle(pg, { schema, casing: "snake_case" });
  await migrate(db, { migrationsFolder: "drizzle" });
  expect(await asUser(db as unknown as Db, "someone", (tx) => tx.select().from(schema.notes))).toEqual([]);
  await pg.close();
});
