import { useQueryErrorResetBoundary } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button.tsx";

/**
 * Shown in place of a page that failed to load or crashed (the router's default, main.tsx). Deliberately general: the
 * error itself can be a technical message, and it's in the browser's console.
 */
export function ErrorPage() {
  const router = useRouter();
  const { reset } = useQueryErrorResetBoundary();
  const [retrying, setRetrying] = useState(false);

  // a failed query may be asked again once this page is shown
  useEffect(() => reset(), [reset]);

  async function retry() {
    setRetrying(true);
    await router.invalidate(); // runs the page's loaders again and shows the page if they succeed
    setRetrying(false);
  }

  return (
    <main role="alert" className="space-y-4">
      <div className="space-y-1">
        <h1 className="font-semibold text-lg">This page couldn't be loaded</h1>
        <p className="text-muted-foreground">
          Check your connection and try again. If it keeps failing, come back later.
        </p>
      </div>
      <Button onClick={retry} disabled={retrying}>
        Try again
      </Button>
    </main>
  );
}
