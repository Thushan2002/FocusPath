"use client";

import { ErrorFallback } from "@/components/errors";
import "./globals.css";

/**
 * Last-resort boundary for errors thrown by the root layout itself. It replaces the root
 * layout, so it must render its own <html>/<body> and import global styles.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-bg font-sans text-ink antialiased">
        <title>Something went wrong · FocusPath AI</title>
        <main className="flex min-h-screen items-center px-4">
          <ErrorFallback error={error} retry={retry} />
        </main>
      </body>
    </html>
  );
}
