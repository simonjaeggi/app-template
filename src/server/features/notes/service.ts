import { notDeleted, softDelete } from "@bottomstearablesesameremover/db";
import { and, desc, eq } from "drizzle-orm";
import { asUser, type Db } from "../../db/client.ts";
import { notes } from "../../db/schema.ts";
import type { Note, NoteCreate } from "./schemas.ts";

// Notes' business logic and data access. Routes call these; nothing here knows about HTTP. Every function works on one
// user's notes, inside asUser(), so Postgres refuses anyone else's rows even if a filter were missing.

type Row = typeof notes.$inferSelect;
const toNote = (r: Row): Note => ({ id: r.id, title: r.title, body: r.body, createdAt: r.createdAt.toISOString() });

export const listNotes = (db: Db, userId: string): Promise<Note[]> =>
  asUser(db, userId, async (tx) => {
    const rows = await tx
      .select()
      .from(notes)
      .where(and(eq(notes.userId, userId), notDeleted(notes)))
      .orderBy(desc(notes.createdAt), desc(notes.id));
    return rows.map(toNote);
  });

export const createNote = (db: Db, userId: string, input: NoteCreate): Promise<Note> =>
  asUser(db, userId, async (tx) => {
    const [row] = await tx
      .insert(notes)
      .values({ ...input, userId })
      .returning();
    if (!row) throw new Error("Insert returned no row.");
    return toNote(row);
  });

/** Soft delete. False if there's no such note of theirs (or it's already removed). */
export const removeNote = (db: Db, userId: string, id: number): Promise<boolean> =>
  asUser(db, userId, async (tx) => (await softDelete(tx, notes, and(eq(notes.id, id), eq(notes.userId, userId)))) > 0);
