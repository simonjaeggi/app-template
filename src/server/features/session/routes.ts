import { jsonContent } from "@bottomstearablesesameremover/api-kit";
import type { Auth } from "@bottomstearablesesameremover/auth";
import { createRoute, z } from "@hono/zod-openapi";
import { createRouter } from "../../lib/router.ts";

// Internal route (/api/session) for the pages: who's signed in, and how one signs in here. Open to everyone.
// Signing in and out themselves are Better Auth's endpoints under /api/auth (see src/client/lib/auth.ts).

export const SessionSchema = z
  .object({
    user: z.object({ id: z.string(), email: z.string(), name: z.string() }).nullable(),
    signIn: z.object({
      /** Single sign-on, with the provider's name for the button; null when not set up. */
      sso: z.object({ name: z.string() }).nullable(),
      /** Emailed codes (development without a provider only). */
      emailCode: z.boolean(),
    }),
  })
  .openapi("Session");

const get = createRoute({
  method: "get",
  path: "/session",
  summary: "Who's signed in, and the ways to sign in",
  responses: { 200: jsonContent(SessionSchema, "The session.") },
});

export const sessionRoutes = (auth: Auth, ssoName: string | null) =>
  createRouter().openapi(get, (c) => {
    const u = c.var.user;
    return c.json(
      {
        user: u ? { id: u.id, email: u.email, name: u.name } : null,
        signIn: { sso: ssoName ? { name: ssoName } : null, emailCode: auth.methods.emailCode },
      },
      200,
    );
  });
