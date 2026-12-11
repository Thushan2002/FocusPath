"use client";

import { ErrorFallback } from "@/components/errors";
import { paths } from "@/config/routes";

/** Errors inside the signed-in app render within the AppShell, so navigation stays usable. */
export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorFallback error={error} retry={retry} homeHref={paths.today} />;
}
