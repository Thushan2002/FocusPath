import { LoadingRegion } from "@/components/feedback/loading-region";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils/cn";
import { PageHeaderSkeleton, ScoreRowSkeleton, repeat } from "./shared";

/** Mirrors the Progress page: the streak card, then one card per module with a score bar per concept. */
export function ProgressSkeleton() {
  return (
    <LoadingRegion label="Loading your progress…" className="flex flex-col gap-6">
      <PageHeaderSkeleton />
      <Card as="div" className="gap-4">
        <Skeleton className="h-5 w-28 rounded" />
        <Skeleton className="h-6 w-full rounded" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {repeat(4, (i) => (
            <Skeleton key={i} className="h-10 w-24 rounded" />
          ))}
        </div>
      </Card>
      {repeat(3, (m) => (
        <Card as="div" key={m} className="gap-4">
          <Skeleton className={cn("h-5 rounded", m === 0 ? "w-56" : "w-44")} />
          {repeat(3, (c, width) => (
            <ScoreRowSkeleton key={c} badge titleWidth={cn(width, "max-w-64")} />
          ))}
        </Card>
      ))}
    </LoadingRegion>
  );
}
