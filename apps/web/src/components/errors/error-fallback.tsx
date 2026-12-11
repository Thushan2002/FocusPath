"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { paths } from "@/config/routes";
import { clientLogger } from "@/lib/logging/client-logger";
import { cn } from "@/lib/utils/cn";

export interface ErrorFallbackProps {
  /** The thrown value, as passed to an `error.tsx` boundary. */
  error: unknown;
  /** Re-fetch and re-render the failed segment. */
  retry?: () => void;
  title?: string;
  description?: string;
  /** Where the secondary "escape hatch" link points. */
  homeHref?: string;
  className?: string;
}

function digestOf(error: unknown): string | undefined {
  return error instanceof Error ? (error as Error & { digest?: string }).digest : undefined;
}

/**
 * Shared fallback UI for every route-segment error boundary. Server errors arrive here with
 * their message redacted in production, so we show generic copy plus the `digest` that matches
 * the server-side log entry.
 */
export function ErrorFallback({
  error,
  retry,
  title = "Something went wrong",
  description = "An unexpected error stopped this page from loading. Your progress is saved — try again, or head back home.",
  homeHref = paths.home,
  className,
}: ErrorFallbackProps) {
  const digest = digestOf(error);

  useEffect(() => {
    clientLogger.error({ err: error, digest }, "Route segment error boundary");
  }, [error, digest]);

  return (
    <div
      role="alert"
      className={cn(
        "mx-auto flex w-full max-w-md flex-col items-center gap-4 py-16 text-center",
        className,
      )}
    >
      <span className="eyebrow text-warning-ink">Error</span>
      <h1 className="text-2xl font-bold tracking-[-0.01em] text-ink">{title}</h1>
      <p className="text-sm text-muted">{description}</p>
      <div className="mt-2 flex flex-wrap justify-center gap-3">
        {retry && <Button onClick={() => retry()}>Try again</Button>}
        <Button asChild variant="outline">
          <Link href={homeHref}>Go home</Link>
        </Button>
      </div>
      {digest && <p className="font-mono text-xs text-subtle">Reference: {digest}</p>}
    </div>
  );
}
