import { cn } from "@/lib/utils/cn";

type SkeletonTone = "default" | "panel";

export interface SkeletonProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** `panel` for placeholders drawn on the dark brand panel. */
  tone?: SkeletonTone;
}

/**
 * One placeholder block with a shimmer. Size and shape it with utilities (`h-4 w-40 rounded-full`)
 * to match the content it stands in for. It is decorative: wrap a whole loading layout in
 * `LoadingRegion`, which announces the wait once, instead of labelling each block.
 */
export function Skeleton({ tone = "default", className, ...props }: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      className={cn("skeleton block rounded-md", tone === "panel" && "skeleton-on-panel", className)}
      {...props}
    />
  );
}

/**
 * A paragraph of placeholder lines. The last line is shorter, as real text usually is.
 * `lineClassName` sets the line height to match the text size it replaces.
 */
export function SkeletonText({
  lines = 3,
  tone,
  className,
  lineClassName = "h-3.5",
  lastLineWidth = "w-3/5",
}: {
  lines?: number;
  tone?: SkeletonTone;
  className?: string;
  lineClassName?: string;
  lastLineWidth?: string;
}) {
  return (
    <span aria-hidden="true" className={cn("flex flex-col gap-2", className)}>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton
          key={i}
          tone={tone}
          className={cn("w-full rounded", lineClassName, i === lines - 1 && lines > 1 && lastLineWidth)}
        />
      ))}
    </span>
  );
}
