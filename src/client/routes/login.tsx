import { createFileRoute, redirect } from "@tanstack/react-router";
import { z } from "zod";
import { LoginPage } from "../features/session/LoginPage.tsx";
import { sessionQuery } from "../features/session/queries.ts";

export const Route = createFileRoute("/login")({
  // the provider sends people back here with ?error=… when signing in fails
  validateSearch: z.object({ error: z.string().optional() }),
  beforeLoad: async ({ context }) => {
    if ((await context.queryClient.ensureQueryData(sessionQuery)).user) throw redirect({ to: "/" });
  },
  component: function Login() {
    return <LoginPage error={Route.useSearch().error} />;
  },
});
