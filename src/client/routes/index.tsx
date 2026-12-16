import { createFileRoute } from "@tanstack/react-router";
import { NotesPage } from "../features/notes/NotesPage.tsx";
import { notesQuery } from "../features/notes/queries.ts";

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(notesQuery),
  component: NotesPage,
});
