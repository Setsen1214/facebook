import { verificationCopy } from "@/lib/i18n/copy/verification";
import { cn } from "@/lib/utils";

// Verified mark next to a name (AC-M1-40). The check icon is decorative; the accessible
// name is always the text "Баталгаажсан", shown visually as well unless `compact`.
export function VerifiedBadge({ compact = false, className }: { compact?: boolean; className?: string }) {
  if (compact) {
    return (
      <span role="img" aria-label={verificationCopy.badge} title={verificationCopy.badge} className={cn("inline-flex text-primary", className)}>
        <svg aria-hidden="true" viewBox="0 0 20 20" className="size-[18px]">
          <circle cx="10" cy="10" r="9" className="fill-current" />
          <path d="M6.2 10.3l2.6 2.6 5-5.4" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="stroke-primary-fg" />
        </svg>
      </span>
    );
  }
  return (
    <span
      role="img"
      aria-label={verificationCopy.badge}
      title={verificationCopy.badge}
      className={cn("inline-flex items-center gap-1 rounded-full bg-primary-soft px-2 py-0.5 text-xs font-semibold text-primary-soft-fg", className)}
    >
      <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 fill-current">
        <path d="M6.5 11.2 3.3 8l1.1-1.1 2.1 2.1 5.1-5.1 1.1 1.1z" />
      </svg>
      <span aria-hidden="true">{verificationCopy.badge}</span>
    </span>
  );
}
