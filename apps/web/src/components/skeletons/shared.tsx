import { Card } from "@/components/ui/card";
import { Skeleton, SkeletonText } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils/cn";

/**
 * Page header placeholder: eyebrow, h1 and subtitle. Sizes follow the real header's text,
 * so the title sits at the same height before and after the content arrives.
 */
export function PageHeaderSkeleton({
  eyebrow = true,
  titleWidth = "w-[min(420px,75%)]",
  actions,
}: {
  eyebrow?: boolean;
  titleWidth?: string;
  actions?: React.ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        {eyebrow && <Skeleton className="h-3.5 w-24 rounded" />}
        <Skeleton className={cn("h-9 max-w-full", titleWidth)} />
        <Skeleton className="h-4 w-[min(340px,90%)] rounded" />
      </div>
      {actions}
    </header>
  );
}

/** A standard card with a heading bar and a few lines of text. */
export function CardSkeleton({
  lines = 3,
  className,
  children,
}: {
  lines?: number;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <Card as="div" className={cn("gap-4", className)}>
      <Skeleton className="h-5 w-40 rounded" />
      {lines > 0 && <SkeletonText lines={lines} />}
      {children}
    </Card>
  );
}

/** A labelled score bar, as on Progress and Results: title, value, then the bar. */
export function ScoreRowSkeleton({ titleWidth = "w-48", badge = false }: { titleWidth?: string; badge?: boolean }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <Skeleton className={cn("h-4 rounded", titleWidth)} />
        <span className="flex items-center gap-2.5">
          {badge && <Skeleton className="h-6 w-20 rounded-full" />}
          <Skeleton className="h-4 w-10 rounded" />
        </span>
      </div>
      <Skeleton className="h-2.5 w-full rounded-[5px]" />
    </div>
  );
}

/** Repeats a placeholder `count` times; widths vary so a list doesn't look like a grid. */
export function repeat<T>(count: number, render: (i: number, width: string) => T): T[] {
  const widths = ["w-3/5", "w-2/5", "w-1/2", "w-2/3", "w-[45%]"];
  return Array.from({ length: count }, (_, i) => render(i, widths[i % widths.length]!));
}
