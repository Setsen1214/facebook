import { SkeletonList } from "@/components/ui/Skeleton";
import { common } from "@/lib/i18n/copy/common";

// Route-level loading UI for list screens (AC-M6-04): skeleton rows, announced as busy.
export function RouteLoading({ rows = 4 }: { rows?: number }) {
  return (
    <div className="mx-auto w-full max-w-xl px-3 py-4 sm:px-0" aria-busy="true">
      <p className="sr-only" role="status">{common.loading}</p>
      <SkeletonList rows={rows} />
    </div>
  );
}
