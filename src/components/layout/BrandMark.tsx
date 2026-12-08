import Link from "next/link";
import { site } from "@/config/site";
import { cn } from "@/lib/utils";

// Original mark: an indigo squircle with a check stroke (one verified person), plus the
// wordmark. `compact` shows the mark alone (narrow rail); the link keeps the full name.
export function BrandMark({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <Link
      href="/"
      aria-label={compact ? site.name : undefined}
      className={cn(
        "inline-flex min-h-11 items-center gap-2.5 rounded-xl px-1 text-fg",
        "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40",
        className,
      )}
    >
      <svg aria-hidden="true" viewBox="0 0 32 32" className="size-8 shrink-0">
        <rect width="32" height="32" rx="10" className="fill-primary" />
        <path d="M9.5 16.5l4.2 4.2 8.8-9.4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="text-primary-fg" />
      </svg>
      {!compact && <span className="text-xl font-bold tracking-tight">{site.name}</span>}
    </Link>
  );
}
