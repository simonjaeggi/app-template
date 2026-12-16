import { Scalar } from "@scalar/hono-api-reference";
import { requestId } from "hono/request-id";
import { secureHeaders } from "hono/secure-headers";
import type { Db } from "./db/client.ts";
import { notesRoutes } from "./features/notes/routes.ts";
import { notesV1 } from "./features/notes/v1.ts";
import { createRouter } from "./lib/router.ts";

// The whole server: internal routes under /api, the public contract under /api/v1 with its spec and docs.
// A new feature adds one `.route()` line to each router it has routes in.

/** The public v1 contract. Built once at load, so its spec can be exported without a database (scripts/export-openapi.ts). */
export const v1 = createRouter().route("/", notesV1);

export const v1Spec = () =>
  v1.getOpenAPI31Document({
    openapi: "3.1.0",
    info: { title: "App API", version: "1.0.0", description: "The public API. Errors always use the `Error` schema." },
    servers: [{ url: "/api/v1" }],
  });

// The server URL stays relative (/api/v1), so the docs work behind proxies and on every domain.
v1.doc31("/openapi.json", () => v1Spec());
// showDeveloperTools: Scalar's own toolbar (deploy, share, SDK offers) would otherwise show on localhost.
v1.get("/docs", Scalar({ url: "/api/v1/openapi.json", pageTitle: "App API", showDeveloperTools: "never" }));

export function createApp(db: Db) {
  const app = createRouter()
    .use(requestId())
    .use(secureHeaders({ contentSecurityPolicy: undefined })) // Scalar's docs page loads from a CDN
    .use(async (c, next) => {
      c.set("db", db);
      await next();
    })
    .route("/api/v1", v1)
    .route("/api", notesRoutes);

  // Anything else under /api is a JSON 404 (not the app's index.html, which the static server answers for other paths).
  app.all("/api/*", (c) => c.json({ error: "Not found." }, 404));
  app.onError((err, c) => {
    console.error(`[${c.var.requestId}]`, err);
    return c.json({ error: "Something went wrong on our side." }, 500);
  });
  return app;
}

/** The app's type, for the typed client (src/client/lib/api.ts). */
export type AppType = ReturnType<typeof createApp>;
