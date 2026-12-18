import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, errorMessage } from "../../lib/api.ts";
import { authClient } from "../../lib/auth.ts";

export const sessionQuery = queryOptions({
  queryKey: ["session"],
  queryFn: async () => {
    const res = await api.session.$get();
    if (!res.ok) throw new Error(await errorMessage(res));
    return res.json();
  },
});

/** Signs out here and, with single sign-on, at the provider too (its logout page comes back to /). */
export function useSignOut() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { data, error } = await authClient.signOut();
      if (error) throw new Error(error.message ?? "Couldn't sign out.");
      return data as { url?: string } | null;
    },
    onSuccess: (data) => {
      if (data?.url) window.location.href = data.url;
      else {
        qc.clear();
        window.location.href = "/login";
      }
    },
  });
}
