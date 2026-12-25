import { LoadingRegion } from "@/components/feedback/loading-region";
import { CardSkeleton, PageHeaderSkeleton } from "./shared";

/** Fallback for app routes without a screen-specific skeleton: a header and two cards. */
export function PageSkeleton({ label = "Loading…" }: { label?: string }) {
  return (
    <LoadingRegion label={label} className="flex flex-col gap-6">
      <PageHeaderSkeleton />
      <div className="flex max-w-[820px] flex-col gap-6">
        <CardSkeleton lines={3} />
        <CardSkeleton lines={2} />
      </div>
    </LoadingRegion>
  );
}
