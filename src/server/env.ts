import { envVar, readEnv as readEnvWith, requiredInProduction } from "@bottomstearablesesameremover/api-kit";
import { z } from "zod";

// Every environment variable the server reads, checked once at startup. A missing or invalid one stops the server with
// a readable message instead of failing later on the first request that needs it. Empty values count as unset.
const Env = z
  .object({
    NODE_ENV: envVar.nodeEnv(),
    PORT: envVar.port(),
    DATABASE_URL: envVar.url("DATABASE_URL").optional(),
  })
  .superRefine(requiredInProduction("DATABASE_URL"));

export type Env = z.infer<typeof Env>;

export const readEnv = (source: Record<string, string | undefined> = process.env): Env => readEnvWith(Env, source);
