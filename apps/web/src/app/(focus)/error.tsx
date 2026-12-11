"use client";

import { ErrorFallback } from "@/components/errors";
import { paths } from "@/config/routes";

export default function FocusError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="flex min-h-screen items-center px-4">
      <ErrorFallback
        error={error}
        retry={retry}
        title="Focus mode hit a snag"
        description="Your code draft is saved in this browser. Try again, or return to today's plan."
        homeHref={paths.today}
      />
    </main>
  );
}
