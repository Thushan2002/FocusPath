"use client";

import { useLayoutEffect } from "react";
import { ErrorFallback } from "@/components/errors";
import { InlineScript } from "@/lib/theme/inline-script";
import { THEME_INIT_SCRIPT, applyTheme, getTheme } from "@/lib/theme/theme-store";
import "./globals.css";

/**
 * Last-resort boundary for errors thrown by the root layout itself. It replaces the root
 * layout, so it must render its own <html>/<body> and import global styles.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  // Rendered outside the providers, often client-side where the inline script won't run.
  useLayoutEffect(() => applyTheme(getTheme()), []);
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <InlineScript html={THEME_INIT_SCRIPT} />
      </head>
      <body className="min-h-screen bg-bg font-sans text-ink antialiased">
        <title>Something went wrong · FocusPath AI</title>
        <main className="flex min-h-screen items-center px-4">
          <ErrorFallback error={error} retry={retry} />
        </main>
      </body>
    </html>
  );
}
