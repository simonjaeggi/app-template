import { jsonContent } from "@bottomstearablesesameremover/api-kit";
import { createRoute } from "@hono/zod-openapi";
import { createRouter } from "../../lib/router.ts";
import { NoteListSchema } from "./schemas.ts";
import { listNotes } from "./service.ts";

// Public contract (/api/v1/notes), for other apps and people. Changes here must not break callers: CI compares the
// spec with main (oasdiff) and fails on a breaking change. A breaking change goes into a new version (/api/v2).

const list = createRoute({
  method: "get",
  path: "/notes",
  summary: "All notes, newest first",
  responses: { 200: jsonContent(NoteListSchema, "The notes.") },
});

export const notesV1 = createRouter().openapi(list, async (c) => c.json({ notes: await listNotes(c.var.db) }, 200));
