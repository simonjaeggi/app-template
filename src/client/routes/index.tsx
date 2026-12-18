import { createFileRoute, redirect } from "@tanstack/react-router";
import { NotesPage } from "../features/notes/NotesPage.tsx";
import { notesQuery } from "../features/notes/queries.ts";
import { sessionQuery } from "../features/session/queries.ts";

export const Route = createFileRoute("/")({
  // signed-in only: everyone else goes to the login page
  beforeLoad: async ({ context }) => {
    if (!(await context.queryClient.ensureQueryData(sessionQuery)).user) throw redirect({ to: "/login" });
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(notesQuery),
  component: NotesPage,
});
