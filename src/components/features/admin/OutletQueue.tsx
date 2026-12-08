"use client";

import { useState } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { InfiniteList } from "@/components/ui/InfiniteList";
import { useApiList } from "@/hooks/useApiList";
import { formatDateTime, t } from "@/lib/i18n/format";
import { adminReportsCopy } from "@/lib/i18n/copy/admin-content";
import { adminOutletsCopy as m } from "@/lib/i18n/copy/admin-outlets";
import { ageParts } from "@/lib/sla";
import type { Outlet, OutletQueueItem } from "@/types/news";
import { OutletDecisionForm } from "./OutletDecisionForm";

// Staff outlet queue (AC-M4-01, AC-M4-11, AC-M6-13): pending applications oldest first with
// their waiting time, a link that opens the certificate (audited, 10-minute signed URL) and
// the decision form; then approved outlets, which can be suspended with a reason. Both are
// cursor lists (GET /api/admin/outlets, /api/admin/outlets/approved).
const card = "flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4";
const PENDING = ["approve", "reject"] as const;
const APPROVED = ["suspend"] as const;

export function OutletQueue() {
  const [now] = useState(() => new Date());
  const pending = useApiList<OutletQueueItem>("/admin/outlets");
  const approved = useApiList<Outlet>("/admin/outlets/approved");
  const decided = (id: string) => {
    pending.remove(id);
    void approved.refresh();
  };
  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="outlets-pending" className="flex flex-col gap-3">
        <h2 id="outlets-pending" className="text-lg font-semibold text-fg">{m.pending}</h2>
        <InfiniteList list={pending} label={m.pending} pullToRefresh={false} empty={<EmptyState title={m.empty} />}
          renderItem={(o) => <PendingCard outlet={o} now={now} onDone={() => decided(o.id)} />} />
      </section>
      <section aria-labelledby="outlets-approved" className="flex flex-col gap-3">
        <h2 id="outlets-approved" className="text-lg font-semibold text-fg">{m.approved}</h2>
        <InfiniteList list={approved} label={m.approved} pullToRefresh={false} empty={<EmptyState title={m.approvedEmpty} />}
          renderItem={(o) => (
            <article data-testid="outlet-approved-item" className={card}>
              <h3 className="font-semibold text-fg">{o.name}</h3>
              <OutletDecisionForm id={o.id} options={APPROVED} onDone={() => approved.remove(o.id)} />
            </article>
          )} />
      </section>
    </div>
  );
}

function PendingCard({ outlet: o, now, onDone }: { outlet: OutletQueueItem; now: Date; onDone: () => void }) {
  return (
    <article data-testid="outlet-queue-item" className={card}>
      <h3 className="font-semibold text-fg">{o.name}</h3>
      <p className="text-sm text-fg-muted">
        <time dateTime={o.createdAt}>{formatDateTime(o.createdAt)}</time>
        {" · "}{t(m.waiting, { age: t(adminReportsCopy.age, ageParts(o.createdAt, now)) })}
      </p>
      <p className="whitespace-pre-line text-fg">{o.description}</p>
      {o.hasCert && (
        <a href={`/api/admin/outlets/${o.id}/cert`} target="_blank" rel="noreferrer"
          className="w-fit inline-flex min-h-11 items-center rounded-full bg-primary-soft px-4 text-sm font-semibold text-primary-soft-fg transition-[background-color] duration-150 ease-out hover:bg-primary-soft/70 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40">{m.certOpen}</a>
      )}
      {o.isOwn ? <p className="text-sm text-fg-muted">{m.own}</p> : <OutletDecisionForm id={o.id} options={PENDING} onDone={onDone} />}
    </article>
  );
}
