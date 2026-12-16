import { hc } from "hono/client";
import type { AppType } from "../../server/app.ts";

// Typed client for this app's own API: paths, inputs and answers come from the server's route definitions, so a change
// there that the pages don't follow fails `pnpm typecheck`. Only types are imported; no server code reaches the browser.
export const api = hc<AppType>("/").api;

/** The message of an error answer ({ error }) or a generic one, for showing to people. */
export async function errorMessage(res: Response): Promise<string> {
  const body: unknown = await res.json().catch(() => null);
  if (body && typeof body === "object" && "error" in body && typeof body.error === "string") return body.error;
  return `Something went wrong (${res.status}).`;
}
