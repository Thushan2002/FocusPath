import { cn } from "@/lib/utils/cn";

/**
 * Wraps a skeleton layout. Screen readers hear `label` once (instead of a pile of empty blocks),
 * and the region fades in after a short delay so quick loads never flash a skeleton.
 *
 * Renders a `div` with the given classes, so it can stand in for the layout element it replaces
 * (a flex column, a fragment's parent, a card).
 */
export function LoadingRegion({
  label = "Loading…",
  className,
  children,
}: {
  label?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className={cn("loading-reveal", className)}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}
