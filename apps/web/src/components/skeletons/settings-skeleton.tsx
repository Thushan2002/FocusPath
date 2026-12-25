import { LoadingRegion } from "@/components/feedback/loading-region";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { repeat } from "./shared";

function FieldSkeleton() {
  return (
    <div className="flex flex-col gap-1.5">
      <Skeleton className="h-3.5 w-24 rounded" />
      <Skeleton className="h-11 w-full rounded-md" />
    </div>
  );
}

function SectionSkeleton({ fields }: { fields: number }) {
  return (
    <Card as="div" className="gap-5">
      <div className="flex flex-col gap-1.5">
        <Skeleton className="h-5 w-32 rounded" />
        <Skeleton className="h-3.5 w-3/4 rounded" />
      </div>
      {repeat(fields, (i) => (
        <FieldSkeleton key={i} />
      ))}
      <Skeleton className="h-11 w-36 rounded-md" />
    </Card>
  );
}

/** Mirrors Settings: header with the section links, then the stacked section cards. */
export function SettingsSkeleton() {
  return (
    <LoadingRegion label="Loading your settings…" className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <Skeleton className="h-3.5 w-20 rounded" />
        <Skeleton className="h-9 w-56" />
        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-2">
          {[14, 16, 16, 24, 18, 26].map((w, i) => (
            <Skeleton key={i} className="h-3.5 rounded" style={{ width: `${w * 4}px` }} />
          ))}
        </div>
      </header>
      <div className="flex max-w-[720px] flex-col gap-6">
        <SectionSkeleton fields={2} />
        <SectionSkeleton fields={2} />
        <SectionSkeleton fields={1} />
      </div>
    </LoadingRegion>
  );
}
