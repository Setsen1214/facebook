import { Skeleton } from "@/components/ui/Skeleton";
import { common } from "@/lib/i18n/mn/common";

// Three placeholder post cards while the first feed page loads (spec: skeletons, 3 cards).
export function FeedSkeleton() {
  return (
    <div role="status" aria-busy="true" data-testid="feed-skeleton" className="flex flex-col gap-3">
      <span className="sr-only">{common.loading}</span>
      {[0, 1, 2].map((i) => (
        <div key={i} className="rounded-xl border border-gray-200 bg-white p-4">
          <div className="flex items-center gap-3">
            <Skeleton className="size-11 rounded-full" />
            <Skeleton className="h-4 w-1/3" />
          </div>
          <Skeleton className="mt-3 h-4 w-full" />
          <Skeleton className="mt-2 h-4 w-2/3" />
        </div>
      ))}
    </div>
  );
}
