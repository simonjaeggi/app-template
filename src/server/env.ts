import { envVar, readEnv as readEnvWith, requiredInProduction } from "@bottomstearablesesameremover/api-kit";
import { z } from "zod";

// Every environment variable the server reads, checked once at startup. A missing or invalid one stops the server with
// a readable message instead of failing later on the first request that needs it. Empty values count as unset.
// Sign-in (the auth package) reads OIDC_*, BETTER_AUTH_* and API_AUDIENCE itself; they're checked here too.
const Env = z
  .object({
    NODE_ENV: envVar.nodeEnv(),
    PORT: envVar.port(),
    DATABASE_URL: envVar.url("DATABASE_URL").optional(),
    /** Signs session cookies and encrypts the provider's tokens: `openssl rand -base64 32`. */
    BETTER_AUTH_SECRET: z.string().min(32, "BETTER_AUTH_SECRET must be at least 32 characters.").optional(),
    BETTER_AUTH_URL: envVar.url("BETTER_AUTH_URL").optional(),
    OIDC_ISSUER: envVar.url("OIDC_ISSUER").optional(),
    OIDC_CLIENT_ID: z.string().optional(),
    OIDC_CLIENT_SECRET: z.string().optional(),
    API_AUDIENCE: z.string().optional(),
  })
  // production has no emailed codes: without the provider nobody could sign in
  .superRefine(
    requiredInProduction("DATABASE_URL", "BETTER_AUTH_SECRET", "OIDC_ISSUER", "OIDC_CLIENT_ID", "OIDC_CLIENT_SECRET"),
  );

export type Env = z.infer<typeof Env>;

export const readEnv = (source: Record<string, string | undefined> = process.env): Env => readEnvWith(Env, source);
