"use client";

import { ErrorFallback } from "@/components/errors";

/** Catches errors in any segment that has no closer `error.tsx` (auth pages, onboarding, …). */
export default function RootError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="flex min-h-screen items-center px-4">
      <ErrorFallback error={error} retry={retry} />
    </main>
  );
}
