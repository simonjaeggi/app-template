import { useSuspenseQuery } from "@tanstack/react-query";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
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
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" aria-label="Title" />
        <Textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Note (optional)"
          aria-label="Note"
          rows={3}
        />
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={create.isPending}>
            Add note
          </Button>
          {create.error && <p className="text-destructive text-sm">{create.error.message}</p>}
        </div>
      </form>

      {notes.length === 0 ? (
        <p className="text-muted-foreground">No notes yet.</p>
      ) : (
        <ul className="divide-y divide-border">
          {notes.map((n) => (
            <li key={n.id} className="flex items-start justify-between gap-4 py-3">
              <div>
                <p className="font-medium">{n.title}</p>
                {n.body && <p className="whitespace-pre-wrap text-muted-foreground text-sm">{n.body}</p>}
              </div>
              <Button variant="ghost" size="sm" onClick={() => remove.mutate(n.id)}>
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
