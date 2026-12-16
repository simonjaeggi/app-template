import { and, desc, eq, isNull } from "drizzle-orm";
import type { Db } from "../../db/client.ts";
import { notes } from "../../db/schema.ts";
import type { Note, NoteCreate } from "./schemas.ts";

// Notes' business logic and data access. Routes call these; nothing here knows about HTTP.

type Row = typeof notes.$inferSelect;
const toNote = (r: Row): Note => ({ id: r.id, title: r.title, body: r.body, createdAt: r.createdAt.toISOString() });

export async function listNotes(db: Db): Promise<Note[]> {
  const rows = await db
    .select()
    .from(notes)
    .where(isNull(notes.deletedAt))
    .orderBy(desc(notes.createdAt), desc(notes.id));
  return rows.map(toNote);
}

export async function createNote(db: Db, input: NoteCreate): Promise<Note> {
  const [row] = await db.insert(notes).values(input).returning();
  if (!row) throw new Error("Insert returned no row.");
  return toNote(row);
}

/** Soft delete. False if there's no such note (or it's already removed). */
export async function removeNote(db: Db, id: number): Promise<boolean> {
  const rows = await db
    .update(notes)
    .set({ deletedAt: new Date() })
    .where(and(eq(notes.id, id), isNull(notes.deletedAt)))
    .returning({ id: notes.id });
  return rows.length > 0;
}
