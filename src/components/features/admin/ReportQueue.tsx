"use client";

import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";
import { InfiniteList } from "@/components/ui/InfiniteList";
import { useApiList } from "@/hooks/useApiList";
import { t } from "@/lib/i18n/format";
import { adminReportsCopy as m } from "@/lib/i18n/mn/admin-content";
import { reportsCopy as r } from "@/lib/i18n/mn/reports";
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
      className={cn("flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-gray-200 bg-white p-3 text-sm text-gray-900", x.slaBreached && "border-amber-500 bg-amber-50")}>
      <span className={cn("rounded px-2 py-0.5 text-xs font-semibold", x.priority === "urgent" ? "bg-red-100 text-red-900" : "bg-gray-100 text-gray-900")}>
        {r.priorities[x.priority]}
      </span>
      <span className="font-medium">{m.targets[x.targetType]}</span>
      <span>{r.reasons[x.reason]}</span>
      <span className="text-gray-700">{m.columns.age}: {age}</span>
      {x.slaBreached && <span className="rounded bg-amber-200 px-1.5 py-0.5 text-xs font-semibold text-amber-950">{r.slaBreached}</span>}
      <Link href={`/admin/reports/${x.id}`} className="ml-auto inline-flex min-h-11 items-center font-medium text-blue-800 underline">
        {m.open}
      </Link>
    </article>
  );
}
