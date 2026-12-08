"use client";

import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";
import { InfiniteList } from "@/components/ui/InfiniteList";
import { useApiList } from "@/hooks/useApiList";
import { t } from "@/lib/i18n/format";
import { adminReportsCopy as m } from "@/lib/i18n/copy/admin-content";
import { reportsCopy as r } from "@/lib/i18n/copy/reports";
import { cn } from "@/lib/utils";
import type { QueueReport } from "@/types/report";

// Open reports for staff (AC-M2-19, AC-M2-20): GET /api/admin/reports through the shared
// list hook (AC-M2-32). Urgent first, then oldest; age shown, an urgent report past 12 h
// says so in text (not color alone).
export function ReportQueue() {
  const list = useApiList<QueueReport>("/admin/reports");
  return (
    <InfiniteList list={list} label={m.caption} pullToRefresh={false} empty={<EmptyState title={m.empty} />}
      renderItem={(x) => <ReportRow report={x} />} />
  );
}

function ReportRow({ report: x }: { report: QueueReport }) {
  const age = t(m.age, { days: Math.floor(x.ageHours / 24), hours: x.ageHours % 24 });
  return (
    <article data-testid="report-row" data-sla-breached={x.slaBreached || undefined}
      className={cn("flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-line bg-surface p-3 text-sm text-fg", x.slaBreached && "border-warning bg-warning-soft")}>
      <span className={cn("rounded px-2 py-0.5 text-xs font-semibold", x.priority === "urgent" ? "bg-danger-soft text-danger" : "bg-surface-2 text-fg")}>
        {r.priorities[x.priority]}
      </span>
      <span className="font-medium">{m.targets[x.targetType]}</span>
      <span>{r.reasons[x.reason]}</span>
      <span className="text-fg-muted">{m.columns.age}: {age}</span>
      {x.slaBreached && <span className="rounded bg-warning-soft px-1.5 py-0.5 text-xs font-semibold text-warning-fg">{r.slaBreached}</span>}
      <Link href={`/admin/reports/${x.id}`} className="ml-auto inline-flex min-h-11 items-center rounded-full bg-primary-soft px-4 text-sm font-semibold text-primary-soft-fg transition-[background-color] duration-150 ease-out hover:bg-primary-soft/70 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40">
        {m.open}
      </Link>
    </article>
  );
}
