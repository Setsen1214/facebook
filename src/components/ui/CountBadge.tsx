import { cn } from "@/lib/utils";

/** Small unread pill over an icon; hidden from assistive tech (the link label carries the count). */
export function CountBadge({ count, className }: { count: number; className?: string }) {
  if (count <= 0) return null;
  return (
    <span
      aria-hidden="true"
      data-testid="unread-count"
      className={cn(
        "absolute min-w-5 rounded-full bg-primary px-1 text-center text-[11px] font-bold leading-5 tabular-nums text-primary-fg ring-2 ring-surface",
        className,
      )}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}
