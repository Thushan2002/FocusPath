import Link from "next/link";
import { Button } from "@/components/ui/button";
import { paths } from "@/config/routes";

/** Shared "404" content, rendered by `not-found.tsx` files inside their segment's layout. */
export function NotFoundView({
  title = "We couldn't find that page",
  description = "It may have been moved, or it belongs to a different account.",
  homeHref = paths.home,
}: {
  title?: string;
  description?: string;
  homeHref?: string;
}) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-center gap-4 py-16 text-center">
      <span className="eyebrow text-primary-ink">404</span>
      <h1 className="text-2xl font-bold tracking-[-0.01em] text-ink">{title}</h1>
      <p className="text-sm text-muted">{description}</p>
      <Button asChild className="mt-2">
        <Link href={homeHref}>Go home</Link>
      </Button>
    </div>
  );
}
