import { softDeleteColumn } from "@bottomstearablesesameremover/db";
import { integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";

// The database schema. Change it here, then `pnpm db:generate` writes a migration into drizzle/ (commit it).
// Migrations run as a deploy step (`build:vercel`), never on a request.

export const notes = pgTable("notes", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  title: text().notNull(),
  body: text().notNull().default(""),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  /** Removed notes are kept (soft delete), so they can be restored. */
  deletedAt: softDeleteColumn(),
});
