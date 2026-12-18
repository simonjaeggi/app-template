import { ownRows, softDeleteColumn } from "@bottomstearablesesameremover/db";
import { index, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { user } from "./auth-schema.ts";

// The database schema. Change it here, then `pnpm db:generate` writes a migration into drizzle/ (commit it).
// Migrations run as a deploy step (`build:vercel`), never on a request.

// Better Auth's tables (user, session, account, verification), from the auth package.
export * from "./auth-schema.ts";

export const notes = pgTable(
  "notes",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    /** Whose note it is. Row-level security (ownRows) shows it to nobody else. */
    userId: text()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text().notNull(),
    body: text().notNull().default(""),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    /** Removed notes are kept (soft delete), so they can be restored. */
    deletedAt: softDeleteColumn(),
  },
  (t) => [index().on(t.userId), ownRows(t.userId)],
).enableRLS();
