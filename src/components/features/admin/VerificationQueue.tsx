import Link from "next/link";
import { formatDateTime } from "@/lib/i18n/format";
import { reviewCopy as t } from "@/lib/i18n/mn/verification-admin";
import { ageParts, isOverdue, oldestFirst } from "@/lib/sla";
import { cn } from "@/lib/utils";
import type { QueueItem } from "@/types/verification";

// Pending requests, oldest first, with age; over 48 h highlighted with text, not color
// alone (AC-M1-43). Scrolls sideways on phones.
export function VerificationQueue({ items, now = new Date() }: { items: QueueItem[]; now?: Date }) {
  if (items.length === 0) return <p className="text-gray-700">{t.empty}</p>;
  const c = t.columns;
  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white" tabIndex={0} role="region" aria-label={t.queueCaption}>
      <table className="min-w-full text-left text-sm text-gray-900">
        <caption className="sr-only">{t.queueCaption}</caption>
        <thead className="bg-gray-100">
          <tr>{[c.user, c.submitted, c.age, c.open].map((h) => <th key={h} scope="col" className="px-3 py-2 font-semibold">{h}</th>)}</tr>
        </thead>
        <tbody>
          {oldestFirst(items).map((r) => {
            const late = isOverdue(r.submittedAt, now);
            const { days, hours } = ageParts(r.submittedAt, now);
            return (
              <tr key={r.id} data-overdue={late || undefined} className={cn("border-t border-gray-200", late && "bg-amber-50")}>
                <td className="px-3 py-2">{r.displayName}</td>
                <td className="whitespace-nowrap px-3 py-2"><time dateTime={r.submittedAt}>{formatDateTime(r.submittedAt)}</time></td>
                <td className="whitespace-nowrap px-3 py-2">
                  {days > 0 ? t.days(days, hours) : t.hours(hours)}
                  {late && <span className="ml-2 rounded bg-amber-200 px-1.5 py-0.5 text-xs font-semibold text-amber-950">{t.overdue}</span>}
                </td>
                <td className="px-3 py-2">
                  <Link href={`/admin/verification/${r.id}`} className="inline-flex min-h-11 items-center text-blue-800 underline">{t.open}</Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
