import { LoadingRegion } from "@/components/feedback/loading-region";
import { Card } from "@/components/ui/card";
import { Skeleton, SkeletonText } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils/cn";
import { repeat } from "./shared";

/** The exercise card: title, prompt, dark code editor and the run/submit buttons. */
function ExerciseCardSkeleton({ caption }: { caption?: React.ReactNode }) {
  return (
    <Card as="div" className="gap-4">
      {caption}
      <Skeleton className="h-5 w-2/3 rounded" />
      <SkeletonText lines={3} />
      <div className="overflow-hidden rounded-xl bg-code-bg">
        <div className="flex items-center justify-between bg-code-bar px-4 py-2.5">
          <Skeleton tone="panel" className="h-3.5 w-20 rounded" />
          <Skeleton tone="panel" className="h-3.5 w-40 rounded" />
        </div>
        <div className="flex min-h-[180px] flex-col gap-2.5 p-4">
          {["w-1/3", "w-1/2", "w-2/5", "w-3/5", "w-1/4"].map((w, i) => (
            <Skeleton key={i} tone="panel" className={cn("h-3 rounded", w, i > 0 && i < 4 && "ml-6")} />
          ))}
        </div>
      </div>
      <div className="flex flex-wrap gap-2.5">
        <Skeleton className="h-11 w-28 rounded-md" />
        <Skeleton className="h-11 w-36 rounded-md" />
      </div>
    </Card>
  );
}

/**
 * Exercise placeholder while exercises load inside Focus mode. Generating them can take a few
 * seconds, so it keeps a visible caption as well as the skeleton.
 */
export function ExercisePanelLoading({ conceptTitle }: { conceptTitle: string }) {
  const label = `Preparing exercises for ${conceptTitle}…`;
  return (
    <LoadingRegion label={label}>
      <ExerciseCardSkeleton
        caption={
          <p aria-hidden="true" className="m-0 text-[15px] text-muted">
            {label}
          </p>
        }
      />
    </LoadingRegion>
  );
}

/** Mirrors Focus mode: top bar, objective, exercise, explanation, and the tutor alongside. */
export function FocusSkeleton() {
  return (
    <LoadingRegion label="Loading focus mode…" className="flex min-h-screen flex-col bg-bg">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface px-[clamp(16px,3vw,32px)] py-3.5">
        <div className="flex items-center gap-3.5">
          <Skeleton className="h-11 w-11 rounded-md" />
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-3 w-20 rounded" />
            <Skeleton className="h-4 w-56 rounded" />
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <Skeleton className="h-11 w-32 rounded-lg" />
          <Skeleton className="h-11 w-28 rounded-lg" />
          <Skeleton className="h-11 w-11 rounded-md" />
        </div>
      </div>

      <div className="flex flex-1 flex-wrap items-start gap-6 p-[clamp(16px,3vw,32px)]">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
          <Card as="div" className="gap-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-3.5 w-40 rounded" />
            </div>
            <SkeletonText lines={2} />
            <div className="grid grid-cols-[repeat(auto-fit,minmax(120px,1fr))] gap-2">
              {repeat(4, (i) => (
                <Skeleton key={i} className="h-14 rounded-lg" />
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3 border-t border-line-soft pt-4">
              <Skeleton className="h-3.5 w-28 rounded" />
              <Skeleton className="h-11 w-48 rounded-md" />
            </div>
          </Card>

          <ExerciseCardSkeleton />

          <Card as="div" className="gap-2.5">
            <Skeleton className="h-4 w-52 rounded" />
            <Skeleton className="h-[104px] w-full rounded-lg" />
          </Card>
        </div>

        <div className="flex min-w-0 flex-[1_1_360px] flex-col overflow-hidden rounded-3xl border border-line bg-surface">
          <div className="flex items-center gap-3 border-b border-line px-5 py-4">
            <Skeleton className="h-9 w-9 rounded-md" />
            <div className="flex flex-col gap-1.5">
              <Skeleton className="h-4 w-20 rounded" />
              <Skeleton className="h-3 w-48 rounded" />
            </div>
          </div>
          <div className="flex flex-col gap-4 p-5">
            <SkeletonText lines={2} />
            <Skeleton className="h-24 w-full rounded-lg" />
            <div className="flex flex-wrap gap-2">
              {["w-36", "w-32", "w-20"].map((w) => (
                <Skeleton key={w} className={cn("h-9 rounded-full", w)} />
              ))}
            </div>
          </div>
          <div className="flex gap-2 border-t border-line px-4 py-3.5">
            <Skeleton className="h-11 flex-1 rounded-md" />
            <Skeleton className="h-11 w-11 rounded-md" />
          </div>
        </div>
      </div>
    </LoadingRegion>
  );
}
