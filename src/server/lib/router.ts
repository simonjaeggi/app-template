import { OpenAPIHono, z } from "@hono/zod-openapi";
import type { Db } from "../db/client.ts";

// Pieces every router shares. These move to @bottomstearablesesameremover/api-kit once it exists.

/** What every handler can read from `c.var`. */
export type AppEnv = { Variables: { db: Db } };

/** The one error shape of every route: `error` is written for people (pages show it), `issues` lists each problem. */
export const ErrorSchema = z
  .object({
    error: z.string(),
    issues: z.array(z.object({ path: z.array(z.union([z.string(), z.number()])), message: z.string() })).optional(),
  })
  .openapi("Error");

export const errorResponse = (description: string) => ({
  description,
  content: { "application/json": { schema: ErrorSchema } },
});

/** A router whose invalid input (params, query, body) is answered with a 400 in the shape above. */
export const createRouter = () =>
  new OpenAPIHono<AppEnv>({
    defaultHook: (result, c) => {
      if (result.success) return;
      const issues = result.error.issues.map((i) => ({
        path: i.path.map((p) => (typeof p === "number" ? p : String(p))),
        message: i.message,
      }));
      return c.json({ error: issues[0]?.message ?? "Invalid input.", issues }, 400);
    },
  });
