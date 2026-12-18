import { createRouter as createApiRouter } from "@bottomstearablesesameremover/api-kit";
import type { Caller, User } from "@bottomstearablesesameremover/auth";
import type { Db } from "../db/client.ts";

/**
 * What every handler can read from `c.var` (requestId comes from api-kit's createApp). `user` is set on internal
 * routes (null only on the few open ones), `caller` on the public v1 routes.
 */
export type AppEnv = { Variables: { db: Db; user: User | null; caller: Caller } };

/** A router of this app: invalid input is answered with a 400 in api-kit's `{ error, issues }` shape. */
export const createRouter = () => createApiRouter<AppEnv>();

/** The signed-in user on internal routes (app.ts lets no request without one through). */
export function signedIn(user: User | null): User {
  if (!user) throw new Error("No user: is this route behind requireUser()?");
  return user;
}
