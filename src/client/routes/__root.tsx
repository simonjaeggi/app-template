import { type QueryClient, useQuery } from "@tanstack/react-query";
import { createRootRouteWithContext, Link, Outlet } from "@tanstack/react-router";
import { Button } from "@/components/ui/button.tsx";
import { sessionQuery, useSignOut } from "../features/session/queries.ts";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: Root,
  notFoundComponent: () => <p className="text-muted-foreground">There's no page here.</p>,
});

function Root() {
  const user = useQuery(sessionQuery).data?.user;
  const signOut = useSignOut();
  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <header className="mb-8 flex items-center justify-between gap-4 border-border border-b pb-4">
        <Link to="/" className="font-semibold text-lg">
          App
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <a href="/api/v1/docs" className="text-muted-foreground hover:text-foreground">
            API docs
          </a>
          {user && (
            <>
              <span className="text-muted-foreground">{user.name || user.email}</span>
              <Button variant="ghost" size="sm" disabled={signOut.isPending} onClick={() => signOut.mutate()}>
                Sign out
              </Button>
            </>
          )}
        </nav>
      </header>
      <Outlet />
    </div>
  );
}
