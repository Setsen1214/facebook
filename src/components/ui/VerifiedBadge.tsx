import { verificationCopy } from "@/lib/i18n/mn/verification";
import { cn } from "@/lib/utils";

// Verified mark next to a name (AC-M1-40). The check icon is decorative; the accessible
// name is always the text "Баталгаажсан", shown visually as well unless `compact`.
export function VerifiedBadge({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <span
      role="img"
      aria-label={verificationCopy.badge}
      title={verificationCopy.badge}
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-blue-100 px-1.5 py-0.5 text-xs font-medium text-blue-900",
        className,
      )}
    >
      <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 fill-current">
        <path d="M6.5 11.2 3.3 8l1.1-1.1 2.1 2.1 5.1-5.1 1.1 1.1z" />
      </svg>
      {!compact && <span aria-hidden="true">{verificationCopy.badge}</span>}
    </span>
  );
}
