import { errorResponse, jsonContent } from "@bottomstearablesesameremover/api-kit";
import { createRoute } from "@hono/zod-openapi";
import { createRouter } from "../../lib/router.ts";
import { NoteListSchema } from "./schemas.ts";
import { listNotes } from "./service.ts";

// Public contract (/api/v1/notes), for other apps and people. Changes here must not break callers: CI compares the
// spec with main (oasdiff) and fails on a breaking change. A breaking change goes into a new version (/api/v2).
// Callers send a ZITADEL access token meant for this app (app.ts checks it); they get the notes of the token's owner.

const list = createRoute({
  method: "get",
  path: "/notes",
  summary: "Your notes, newest first",
  security: [{ bearer: [] }],
  responses: {
    200: jsonContent(NoteListSchema, "The notes of the token's owner (none if they never signed in here)."),
    401: errorResponse("Missing, invalid or inactive token, or one not meant for this API."),
  },
});

export const notesV1 = createRouter().openapi(list, async (c) => {
  const { userId } = c.var.caller;
  return c.json({ notes: userId ? await listNotes(c.var.db, userId) : [] }, 200);
});
