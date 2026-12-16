import { getRequestListener } from "@hono/node-server";
import { createApp } from "./app.ts";
import { openDb } from "./db/client.ts";
import { readEnv } from "./env.ts";

// The Vercel Function: every /api request goes here (scripts/vercel-output.ts routes it). The pages are static files
// on Vercel's CDN. The app is created once per instance and reused across requests.

const app = createApp(await openDb(readEnv()));

export default getRequestListener(app.fetch);
