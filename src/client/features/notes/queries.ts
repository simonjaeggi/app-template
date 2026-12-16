import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, errorMessage } from "../../lib/api.ts";

export const notesQuery = queryOptions({
  queryKey: ["notes"],
  queryFn: async () => {
    const res = await api.notes.$get();
    if (!res.ok) throw new Error(await errorMessage(res));
    return (await res.json()).notes;
  },
});

export function useCreateNote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { title: string; body: string }) => {
      const res = await api.notes.$post({ json: input });
      if (!res.ok) throw new Error(await errorMessage(res));
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: notesQuery.queryKey }),
  });
}

export function useRemoveNote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const res = await api.notes[":id"].$delete({ param: { id: String(id) } });
      if (!res.ok) throw new Error(await errorMessage(res));
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: notesQuery.queryKey }),
  });
}
