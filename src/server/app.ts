import { createApp as createApiApp, createPublicApi } from "@bottomstearablesesameremover/api-kit";
import type { Db } from "./db/client.ts";
import { notesRoutes } from "./features/notes/routes.ts";
import { notesV1 } from "./features/notes/v1.ts";
import type { AppEnv } from "./lib/router.ts";

// The whole server: internal routes under /api, the public contract under /api/v1 with its spec and docs.
// A new feature adds one `.route()` line to each router it has routes in.

/**
 * The public v1 contract: CORS for other apps, the spec at /api/v1/openapi.json, docs at /api/v1/docs. Built once at
 * load, so its spec can be exported without a database (scripts/export-openapi.ts).
 */
const publicApi = createPublicApi<AppEnv>({
  info: { title: "App API", version: "1.0.0", description: "The public API. Errors always use the `Error` schema." },
});
export const v1 = publicApi.router.route("/", notesV1);
export const v1Spec = publicApi.spec;

export function createApp(db: Db) {
  // createApp: request ids, secure headers, a JSON 404 for unknown /api paths and a JSON 500 for errors.
  return createApiApp<AppEnv>()
    .use(async (c, next) => {
      c.set("db", db);
      await next();
    })
    .route("/api/v1", v1)
    .route("/api", notesRoutes);
}

/** The app's type, for the typed client (src/client/lib/api.ts). */
export type AppType = ReturnType<typeof createApp>;
