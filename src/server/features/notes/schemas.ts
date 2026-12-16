import { z } from "@hono/zod-openapi";
import { normaliseBody, normaliseTitle } from "./logic.ts";

// The contract of the notes routes: what they accept and what they answer. The routes validate with these, the
// client is typed from them, and the OpenAPI spec is generated from them.

export const NoteSchema = z
  .object({
    id: z.number().int().positive(),
    title: z.string(),
    body: z.string(),
    createdAt: z.iso.datetime(),
  })
  .openapi("Note");

export const NoteListSchema = z.object({ notes: z.array(NoteSchema) }).openapi("NoteList");

export const NoteCreateSchema = z
  .object({
    title: z
      .string({ error: "Give the note a title." })
      .transform(normaliseTitle)
      .pipe(z.string().min(1, "Give the note a title.").max(120, "Keep the title under 120 characters.")),
    body: z
      .string()
      .transform(normaliseBody)
      .pipe(z.string().max(10_000, "Keep the note under 10,000 characters."))
      .default(""),
  })
  .openapi("NoteCreate");

export const NoteIdParams = z.object({
  id: z.coerce
    .number({ error: "No such note." })
    .int("No such note.")
    .positive("No such note.")
    .max(2 ** 31 - 1, "No such note.")
    .openapi({ param: { name: "id", in: "path" }, example: 1 }),
});

export type Note = z.infer<typeof NoteSchema>;
export type NoteCreate = z.infer<typeof NoteCreateSchema>;
