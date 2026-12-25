import { LoadingRegion } from "@/components/feedback/loading-region";
import { Card } from "@/components/ui/card";
import { Skeleton, SkeletonText } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils/cn";
import { PageHeaderSkeleton, ScoreRowSkeleton, repeat } from "./shared";

/** Mirrors the quiz: question cards with four options, and the sticky submit bar. */
export function QuizSkeleton() {
  return (
    <LoadingRegion label="Loading quiz…" className="flex flex-col gap-6">
      <PageHeaderSkeleton />
      <div className="flex max-w-[820px] flex-col gap-4">
        {repeat(3, (q) => (
          <Card as="div" key={q} className="gap-3">
            <Skeleton className={cn("h-4 rounded", q === 1 ? "w-3/4" : "w-4/5")} />
            <div className="flex flex-col gap-2">
              {repeat(4, (o, w) => (
                <div
                  key={o}
                  className="flex min-h-12 items-center gap-3 rounded-lg border-[1.5px] border-line px-3.5 py-2.5"
                >
                  <Skeleton className="h-[18px] w-[18px] flex-none rounded-full" />
                  <Skeleton className={cn("h-3.5 rounded", w)} />
                </div>
              ))}
            </div>
          </Card>
        ))}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-5 py-4">
          <Skeleton className="h-3.5 w-28 rounded" />
          <Skeleton className="h-[52px] w-44 rounded-lg" />
        </div>
      </div>
    </LoadingRegion>
  );
}

/** Mirrors Results: breakdown and evidence on the left, next step and revision plan on the right. */
export function ResultsSkeleton() {
  return (
    <LoadingRegion label="Loading results…" className="flex flex-col gap-6">
      <PageHeaderSkeleton actions={<Skeleton className="h-11 w-24 rounded-full" />} />

      <div className="flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-6">
          <Card as="div" className="gap-[18px]">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <Skeleton className="h-5 w-56 rounded" />
              <Skeleton className="h-3.5 w-48 rounded" />
            </div>
            <div className="border-b border-line-soft pb-4">
              <ScoreRowSkeleton titleWidth="w-44" badge />
            </div>
            {repeat(3, (i, width) => (
              <ScoreRowSkeleton key={i} titleWidth={cn(width, "max-w-56")} />
            ))}
          </Card>

          <Card as="div" className="gap-4">
            <Skeleton className="h-5 w-64 rounded" />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {repeat(3, (i) => (
                <div key={i} className="flex flex-col gap-2 rounded-[14px] bg-bg p-4">
                  <Skeleton className="h-3 w-16 rounded" />
                  <Skeleton className="h-7 w-20" />
                  <Skeleton className="h-3 w-28 rounded" />
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-6">
          <div className="flex flex-col gap-3.5 rounded-3xl bg-panel p-6">
            <Skeleton tone="panel" className="h-3.5 w-28 rounded" />
            <Skeleton tone="panel" className="h-6 w-4/5" />
            <SkeletonText tone="panel" lines={3} />
            <Skeleton tone="panel" className="h-12 w-full rounded-lg" />
          </div>

          <Card as="div" className="gap-4">
            <div className="flex flex-col gap-1.5">
              <Skeleton className="h-5 w-40 rounded" />
              <Skeleton className="h-3.5 w-44 rounded" />
            </div>
            <div className="flex flex-col">
              {repeat(3, (i, width) => (
                <div key={i} className="flex items-start gap-3.5 border-b border-line-soft py-2.5 last:border-b-0">
                  <Skeleton className="mt-1 h-3 w-3 flex-none rounded-full" />
                  <span className="flex flex-1 flex-col gap-1.5">
                    <Skeleton className={cn("h-3.5 rounded", width)} />
                    <Skeleton className="h-3 w-24 rounded" />
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </LoadingRegion>
  );
}
