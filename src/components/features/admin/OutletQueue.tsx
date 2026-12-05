import { EmptyState } from "@/components/ui/EmptyState";
import { formatDateTime, t } from "@/lib/i18n/format";
import { adminOutletsCopy as m } from "@/lib/i18n/mn/admin-outlets";
import { adminReportsCopy } from "@/lib/i18n/mn/admin-content";
import { ageParts } from "@/lib/sla";
import type { Outlet, OutletQueueItem } from "@/types/news";
import { OutletDecisionForm } from "./OutletDecisionForm";

// Staff outlet queue (AC-M4-01, AC-M4-11): pending applications oldest first with their
// waiting time, a link that opens the certificate (audited, 10-minute signed URL) and the
// decision form; then approved outlets, which can be suspended with a reason.
const card = "flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4";
const PENDING = ["approve", "reject"] as const;
const APPROVED = ["suspend"] as const;

export function OutletQueue({ pending, approved, now = new Date() }: { pending: OutletQueueItem[]; approved: Outlet[]; now?: Date }) {
  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="outlets-pending" className="flex flex-col gap-3">
        <h2 id="outlets-pending" className="text-lg font-semibold text-gray-900">{m.pending}</h2>
        {pending.length === 0 ? <EmptyState title={m.empty} /> : pending.map((o) => (
          <article key={o.id} data-testid="outlet-queue-item" className={card}>
            <h3 className="font-semibold text-gray-900">{o.name}</h3>
            <p className="text-sm text-gray-700">
              <time dateTime={o.createdAt}>{formatDateTime(o.createdAt)}</time>
              {" · "}{t(m.waiting, { age: t(adminReportsCopy.age, ageParts(o.createdAt, now)) })}
            </p>
            <p className="whitespace-pre-line text-gray-900">{o.description}</p>
            {o.hasCert && (
              <a href={`/api/admin/outlets/${o.id}/cert`} target="_blank" rel="noreferrer"
                className="inline-flex min-h-11 w-fit items-center font-medium text-blue-800 underline">{m.certOpen}</a>
            )}
            {o.isOwn ? <p className="text-sm text-gray-700">{m.own}</p> : <OutletDecisionForm id={o.id} options={PENDING} />}
          </article>
        ))}
      </section>
      <section aria-labelledby="outlets-approved" className="flex flex-col gap-3">
        <h2 id="outlets-approved" className="text-lg font-semibold text-gray-900">{m.approved}</h2>
        {approved.length === 0 ? <EmptyState title={m.approvedEmpty} /> : approved.map((o) => (
          <article key={o.id} data-testid="outlet-approved-item" className={card}>
            <h3 className="font-semibold text-gray-900">{o.name}</h3>
            <OutletDecisionForm id={o.id} options={APPROVED} />
          </article>
        ))}
      </section>
    </div>
  );
}
