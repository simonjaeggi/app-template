import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { createApp } from "./app.ts";
import { openDb } from "./db/client.ts";
import { readEnv } from "./env.ts";

// Runs the server with Node: `pnpm dev` (API only, Vite serves the pages) or `pnpm start` after `pnpm build`
// (API and the built pages, e.g. in Docker or on any host). On Vercel, vercel.ts is used instead.

const env = readEnv();
const app = createApp(await openDb(env));

if (env.NODE_ENV === "production") {
  app.use("/*", serveStatic({ root: "./dist/client" }));
  app.get("*", serveStatic({ path: "./dist/client/index.html" })); // client-side routes
}

serve({ fetch: app.fetch, port: env.PORT }, (info) => {
  console.log(`API on http://localhost:${info.port}/api (docs: /api/v1/docs)`);
});
