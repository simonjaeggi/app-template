import { emailOTPClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

// Better Auth's client for signing in and out (its endpoints are under /api/auth, same origin). Who's signed in comes
// from /api/session instead (features/session/queries.ts), like any other data.
export const authClient = createAuthClient({ plugins: [emailOTPClient()] });

/** Better Auth's id for the single sign-on provider (the auth package's PROVIDER_ID). */
export const PROVIDER = "zitadel";
