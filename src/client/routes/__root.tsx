import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, Link, Outlet } from "@tanstack/react-router";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: Root,
  notFoundComponent: () => <p className="text-muted">There's no page here.</p>,
});

function Root() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <header className="mb-8 flex items-baseline justify-between border-line border-b pb-4">
        <Link to="/" className="font-semibold text-lg">
          App
        </Link>
        <a href="/api/v1/docs" className="text-muted text-sm hover:text-ink">
          API docs
        </a>
      </header>
      <Outlet />
    </div>
  );
}
