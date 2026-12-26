import { LoadingRegion } from "@/components/feedback/loading-region";
import { Card } from "@/components/ui/card";
import { Skeleton, SkeletonText } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils/cn";
import { PageHeaderSkeleton, repeat } from "./shared";

/** Mirrors the Today dashboard: focus panel and tasks on the left, recommendation and week on the right. */
export function TodaySkeleton() {
  return (
    <LoadingRegion label="Loading today's plan…" className="flex flex-col gap-6">
      <PageHeaderSkeleton
        eyebrow={false}
        titleWidth="w-[min(380px,80%)]"
        actions={
          <div className="flex flex-wrap gap-2.5">
            <Skeleton className="h-11 w-36 rounded-full" />
            <Skeleton className="h-11 w-40 rounded-full" />
          </div>
        }
      />

      {/* Streak nudge line */}
      <Skeleton className="h-5 w-[min(420px,85%)] rounded" />

      <div className="flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-6">
          <div className="flex flex-col gap-5 rounded-3xl bg-panel p-7">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex min-w-0 flex-1 flex-col gap-2.5">
                <Skeleton tone="panel" className="h-3.5 w-28 rounded" />
                <Skeleton tone="panel" className="h-8 w-[min(320px,85%)]" />
                <Skeleton tone="panel" className="h-4 w-[min(300px,75%)] rounded" />
              </div>
              <div className="flex flex-col items-end gap-2">
                <Skeleton tone="panel" className="h-9 w-14" />
                <Skeleton tone="panel" className="h-3.5 w-24 rounded" />
              </div>
            </div>
            <Skeleton tone="panel" className="h-2 w-full rounded" />
            <Skeleton tone="panel" className="h-12 w-52 rounded-lg" />
          </div>

          <Card as="div" className="gap-2">
            <Skeleton className="mb-2 h-5 w-36 rounded" />
            {repeat(4, (i, width) => (
              <div
                key={i}
                className="flex min-h-14 items-center gap-3.5 rounded-lg border border-line-soft px-3 py-2"
              >
                <Skeleton className="h-5 w-5 flex-none rounded" />
                <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <Skeleton className={cn("h-4 rounded", width)} />
                  <Skeleton className="h-3 w-32 rounded" />
                </span>
                <Skeleton className="h-6 w-20 flex-none rounded-full" />
              </div>
            ))}
          </Card>
        </div>

        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-6">
          <Card as="div" className="gap-3.5">
            <Skeleton className="h-3.5 w-32 rounded" />
            <Skeleton className="h-5 w-4/5 rounded" />
            <SkeletonText lines={2} />
            <Skeleton className="h-16 w-full rounded-lg" />
            <Skeleton className="h-11 w-full rounded-md" />
          </Card>

          <Card as="div" className="gap-4">
            <div className="flex items-baseline justify-between">
              <Skeleton className="h-5 w-24 rounded" />
              <Skeleton className="h-3.5 w-28 rounded" />
            </div>
            <div className="flex h-[130px] items-end gap-3 px-1">
              {[45, 70, 30, 85, 55, 20, 60].map((h, i) => (
                <Skeleton key={i} className="flex-1 rounded-t-md rounded-b-none" style={{ height: `${h}%` }} />
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2 border-t border-line-soft pt-3">
              {repeat(3, (i) => (
                <div key={i} className="flex flex-col gap-1.5">
                  <Skeleton className="h-6 w-8" />
                  <Skeleton className="h-3 w-16 rounded" />
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </LoadingRegion>
  );
}
