import { useSuspenseQuery } from "@tanstack/react-query";
import { type FormEvent, useState } from "react";
import { notesQuery, useCreateNote, useRemoveNote } from "./queries.ts";

export function NotesPage() {
  const { data: notes } = useSuspenseQuery(notesQuery);
  const create = useCreateNote();
  const remove = useRemoveNote();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  function submit(e: FormEvent) {
    e.preventDefault();
    create.mutate(
      { title, body },
      {
        onSuccess: () => {
          setTitle("");
          setBody("");
        },
      },
    );
  }

  return (
    <main className="space-y-8">
      <form onSubmit={submit} className="space-y-3">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Title"
          aria-label="Title"
          className="w-full rounded-md border border-line bg-field px-3 py-2 outline-none focus:border-ink"
        />
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Note (optional)"
          aria-label="Note"
          rows={3}
          className="w-full rounded-md border border-line bg-field px-3 py-2 outline-none focus:border-ink"
        />
        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={create.isPending}
            className="rounded-md bg-ink px-4 py-2 font-medium text-on-ink disabled:opacity-50"
          >
            Add note
          </button>
          {create.error && <p className="text-red text-sm">{create.error.message}</p>}
        </div>
      </form>

      {notes.length === 0 ? (
        <p className="text-muted">No notes yet.</p>
      ) : (
        <ul className="divide-y divide-line">
          {notes.map((n) => (
            <li key={n.id} className="flex items-start justify-between gap-4 py-3">
              <div>
                <p className="font-medium">{n.title}</p>
                {n.body && <p className="whitespace-pre-wrap text-muted text-sm">{n.body}</p>}
              </div>
              <button type="button" onClick={() => remove.mutate(n.id)} className="text-muted text-sm hover:text-red">
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
