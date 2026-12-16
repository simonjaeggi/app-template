import { createRouter as createApiRouter } from "@bottomstearablesesameremover/api-kit";
import type { Db } from "../db/client.ts";

/** What every handler can read from `c.var` (requestId comes from api-kit's createApp). */
export type AppEnv = { Variables: { db: Db } };

/** A router of this app: invalid input is answered with a 400 in api-kit's `{ error, issues }` shape. */
export const createRouter = () => createApiRouter<AppEnv>();
