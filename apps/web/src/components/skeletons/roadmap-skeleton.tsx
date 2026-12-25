import { LoadingRegion } from "@/components/feedback/loading-region";
import { Card } from "@/components/ui/card";
import { Skeleton, SkeletonText } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils/cn";
import { PageHeaderSkeleton, repeat } from "./shared";

/**
 * The concept detail panel's contents. Used inside the Roadmap aside while a concept loads,
 * and inside the full Roadmap skeleton.
 */
export function ConceptPanelSkeleton() {
  return (
    <>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-3.5 w-44 rounded" />
        <Skeleton className="h-7 w-3/4" />
        <Skeleton className="h-6 w-24 rounded-full" />
      </div>
      <SkeletonText lines={3} />
      <div className="flex flex-col gap-2.5">
        <Skeleton className="h-3.5 w-32 rounded" />
        {repeat(4, (i, width) => (
          <Skeleton key={i} className={cn("ml-5 h-3.5 rounded", width)} />
        ))}
      </div>
      <Skeleton className="h-[70px] w-full rounded-lg" />
      <div className="flex flex-col gap-2.5">
        <Skeleton className="h-3.5 w-24 rounded" />
        {repeat(3, (i, width) => (
          <span key={i} className="flex items-center gap-2">
            <Skeleton className="h-4 w-4 flex-none rounded-full" />
            <Skeleton className={cn("h-3.5 rounded", width)} />
          </span>
        ))}
      </div>
      <Skeleton className="h-[50px] w-full rounded-lg" />
    </>
  );
}

/** Standalone, announced version of the concept panel placeholder (for client-side loads). */
export function ConceptPanelLoading() {
  return (
    <LoadingRegion label="Loading concept…" className="flex flex-col gap-5">
      <ConceptPanelSkeleton />
    </LoadingRegion>
  );
}

function ModuleRowSkeleton({ open = false, width }: { open?: boolean; width: string }) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl bg-surface",
        open ? "border-[1.5px] border-line" : "border border-line",
      )}
    >
      <div className={cn("flex items-center gap-3.5 px-5", open ? "border-b border-line py-[18px]" : "py-4")}>
        <Skeleton className="h-9 w-9 flex-none rounded-md" />
        <span className="flex min-w-0 flex-1 flex-col gap-1.5">
          <Skeleton className={cn("h-4 rounded", width)} />
          <Skeleton className="h-3 w-4/5 rounded" />
        </span>
        <Skeleton className="h-3.5 w-16 flex-none rounded" />
      </div>
      {open && (
        <div className="flex flex-col p-2">
          {repeat(4, (i, w) => (
            <div key={i} className="flex min-h-[52px] items-center gap-3.5 px-3">
              <Skeleton className="h-3 w-3 flex-none rounded-full" />
              <Skeleton className={cn("h-4 rounded", w)} />
              <Skeleton className="ml-auto h-6 w-20 flex-none rounded-full" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Mirrors the Roadmap screen: header, module progress strip, module list and concept panel. */
export function RoadmapSkeleton() {
  return (
    <LoadingRegion label="Loading your roadmap…" className="flex flex-col gap-6">
      <PageHeaderSkeleton actions={<Skeleton className="h-11 w-24 rounded-md" />} />

      <Card as="div" className="gap-3 rounded-2xl px-6 py-5">
        <div className="flex flex-wrap justify-between gap-2">
          <Skeleton className="h-4 w-56 rounded" />
          <Skeleton className="h-4 w-64 rounded" />
        </div>
        <div className="grid grid-cols-6 gap-1.5">
          {repeat(6, (i) => (
            <Skeleton key={i} className="h-2 rounded" />
          ))}
        </div>
      </Card>

      <div className="flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-[999_1_480px] flex-col gap-3">
          {repeat(5, (i, width) => (
            <ModuleRowSkeleton key={i} open={i === 0} width={width} />
          ))}
        </div>
        <div className="flex min-w-0 flex-[1_1_340px] flex-col gap-5 rounded-2xl border border-line bg-surface p-6">
          <ConceptPanelSkeleton />
        </div>
      </div>
    </LoadingRegion>
  );
}

/** Mirrors the "Building your roadmap" card. */
export function GeneratingSkeleton() {
  return (
    <LoadingRegion
      label="Loading…"
      className="mx-auto mt-[8vh] flex w-full max-w-[560px] flex-col gap-6 rounded-3xl border border-line bg-surface p-8"
    >
      <Skeleton className="h-3.5 w-28 rounded" />
      <Skeleton className="h-8 w-3/4" />
      <Skeleton className="h-2 w-full rounded" />
      <div className="flex flex-col gap-3">
        {repeat(3, (i, width) => (
          <span key={i} className="flex items-center gap-3">
            <Skeleton className="h-2 w-2 flex-none rounded-full" />
            <Skeleton className={cn("h-4 rounded", width)} />
          </span>
        ))}
      </div>
      <Skeleton className="h-3.5 w-4/5 rounded" />
    </LoadingRegion>
  );
}
