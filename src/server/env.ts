import { z } from "zod";

// Every environment variable the server reads, checked once at startup. A missing or invalid one stops the server with
// a readable message instead of failing later on the first request that needs it.
const Env = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().positive().default(3000),
    DATABASE_URL: z.url({ error: "DATABASE_URL must be a postgres:// URL." }).optional(),
  })
  .refine((e) => e.NODE_ENV !== "production" || e.DATABASE_URL, {
    message: "DATABASE_URL is required in production.",
    path: ["DATABASE_URL"],
  });

export type Env = z.infer<typeof Env>;

export function readEnv(source: Record<string, string | undefined> = process.env): Env {
  const result = Env.safeParse(source);
  if (!result.success) throw new Error(`Invalid environment:\n${z.prettifyError(result.error)}`);
  return result.data;
}
