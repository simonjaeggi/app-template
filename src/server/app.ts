import { createApp as createApiApp, createPublicApi } from "@bottomstearablesesameremover/api-kit";
import { type Auth, authRoutes, bearer, oidcSettings, requireUser, session } from "@bottomstearablesesameremover/auth";
import type { Db } from "./db/client.ts";
import { notesRoutes } from "./features/notes/routes.ts";
import { notesV1 } from "./features/notes/v1.ts";
import { sessionRoutes } from "./features/session/routes.ts";
import type { AppEnv } from "./lib/router.ts";

// The whole server: sign-in under /api/auth, internal routes under /api (signed in only, apart from OPEN), the public
// contract under /api/v1 (bearer token, apart from its spec and docs). A new feature adds one `.route()` line to each
// router it has routes in, and is protected without further code.

/** v1 paths without a token: the spec and the docs. */
const V1_OPEN = new Set(["/api/v1/openapi.json", "/api/v1/docs"]);

/**
 * The public v1 contract: CORS for other apps, the spec at /api/v1/openapi.json, docs at /api/v1/docs. Built once at
 * load, so its spec can be exported without a database (scripts/export-openapi.ts).
 */
const publicApi = createPublicApi<AppEnv>({
  info: {
    title: "App API",
    version: "1.0.0",
    description:
      "The public API. Send a ZITADEL access token meant for this app: `Authorization: Bearer <token>`. Errors always use the `Error` schema.",
  },
});
publicApi.router.openAPIRegistry.registerComponent("securitySchemes", "bearer", {
  type: "http",
  scheme: "bearer",
  description: "A ZITADEL access token whose audience includes this app's project.",
});
// Behind the router's CORS, so a preflight needs no token and the caller's page can read a refusal.
publicApi.router.use("/*", (c, next) => (V1_OPEN.has(c.req.path) ? next() : c.var.checkToken(c, next)));
export const v1 = publicApi.router.route("/", notesV1);
export const v1Spec = publicApi.spec;

/** Internal paths anyone may call: who's signed in, and Better Auth's sign-in endpoints. */
const OPEN = (path: string) => path === "/api/session" || path.startsWith("/api/auth/");

export interface AppOptions {
  db: Db;
  auth: Auth;
  /** Where the bearer check reads OIDC_* and API_AUDIENCE. Default: process.env. */
  env?: Record<string, string | undefined>;
}

export function createApp({ db, auth, env = process.env }: AppOptions) {
  const signedInOnly = requireUser<AppEnv>();
  const checkToken = bearer<AppEnv>({ db, env, audience: env.API_AUDIENCE });
  // createApp: request ids, secure headers, a JSON 404 for unknown /api paths and a JSON 500 for errors.
  return createApiApp<AppEnv>()
    .use(async (c, next) => {
      c.set("db", db);
      c.set("checkToken", checkToken);
      await next();
    })
    .route("/api/auth", authRoutes(auth))
    .route("/api/v1", v1)
    .use("/api/*", session(auth))
    .use("/api/*", (c, next) => (OPEN(c.req.path) ? next() : signedInOnly(c, next)))
    .route("/api", sessionRoutes(auth, oidcSettings(env)?.name ?? null))
    .route("/api", notesRoutes);
}

/** The app's type, for the typed client (src/client/lib/api.ts). */
export type AppType = ReturnType<typeof createApp>;
