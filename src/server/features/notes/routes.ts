import { errorResponse, jsonBody, jsonContent } from "@bottomstearablesesameremover/api-kit";
import { createRoute } from "@hono/zod-openapi";
import { createRouter, signedIn } from "../../lib/router.ts";
import { NoteCreateSchema, NoteIdParams, NoteListSchema, NoteSchema } from "./schemas.ts";
import { createNote, listNotes, removeNote } from "./service.ts";

// Internal routes (/api/notes), used by this app's own pages. Unversioned: they change together with the pages.
// Thin on purpose: input is already validated by the schemas, the work happens in service.ts. Signed in only (app.ts):
// each person sees and changes their own notes.

const list = createRoute({
  method: "get",
  path: "/notes",
  summary: "All notes, newest first",
  responses: { 200: jsonContent(NoteListSchema, "The notes."), 401: errorResponse("Not signed in.") },
});

const create = createRoute({
  method: "post",
  path: "/notes",
  summary: "Add a note",
  request: { body: jsonBody(NoteCreateSchema) },
  responses: {
    201: jsonContent(NoteSchema, "The new note."),
    400: errorResponse("Invalid note."),
    401: errorResponse("Not signed in."),
  },
});

const remove = createRoute({
  method: "delete",
  path: "/notes/{id}",
  summary: "Remove a note",
  request: { params: NoteIdParams },
  responses: {
    204: { description: "Removed." },
    401: errorResponse("Not signed in."),
    404: errorResponse("No such note."),
  },
});

export const notesRoutes = createRouter()
  .openapi(list, async (c) => c.json({ notes: await listNotes(c.var.db, signedIn(c.var.user).id) }, 200))
  .openapi(create, async (c) => c.json(await createNote(c.var.db, signedIn(c.var.user).id, c.req.valid("json")), 201))
  .openapi(remove, async (c) =>
    (await removeNote(c.var.db, signedIn(c.var.user).id, c.req.valid("param").id))
      ? c.body(null, 204)
      : c.json({ error: "No such note." }, 404),
  );
