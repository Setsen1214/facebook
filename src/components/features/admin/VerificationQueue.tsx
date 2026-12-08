"use client";

import Link from "next/link";
import { useState } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { InfiniteList } from "@/components/ui/InfiniteList";
import { useApiList } from "@/hooks/useApiList";
import { formatDateTime } from "@/lib/i18n/format";
import { reviewCopy as t } from "@/lib/i18n/copy/verification-admin";
import { ageParts, isOverdue } from "@/lib/sla";
import { cn } from "@/lib/utils";
import type { QueueItem } from "@/types/verification";

// Pending requests, oldest first, with age; over 48 h highlighted with text, not color
// alone (AC-M1-43). A cursor list through GET /api/admin/verification (AC-M6-13).
export function VerificationQueue() {
  const [now] = useState(() => new Date());
  const list = useApiList<QueueItem>("/admin/verification");
  return (
    <InfiniteList list={list} label={t.queueCaption} pullToRefresh={false} empty={<EmptyState title={t.empty} />}
      renderItem={(r) => <QueueRow item={r} now={now} />} />
  );
}

function QueueRow({ item: r, now }: { item: QueueItem; now: Date }) {
  const late = isOverdue(r.submittedAt, now);
  const { days, hours } = ageParts(r.submittedAt, now);
  const c = t.columns;
  return (
    <article data-testid="verification-row" data-overdue={late || undefined}
      className={cn("flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-line bg-surface p-3 text-sm text-fg", late && "border-warning bg-warning-soft")}>
      <span className="font-medium">{r.displayName}</span>
      <span className="text-fg-muted">{c.submitted}: <time dateTime={r.submittedAt}>{formatDateTime(r.submittedAt)}</time></span>
      <span className="text-fg-muted">{c.age}: {days > 0 ? t.days(days, hours) : t.hours(hours)}</span>
      {late && <span className="rounded bg-warning-soft px-1.5 py-0.5 text-xs font-semibold text-warning-fg">{t.overdue}</span>}
      <Link href={`/admin/verification/${r.id}`} className="ml-auto inline-flex min-h-11 items-center rounded-full bg-primary-soft px-4 text-sm font-semibold text-primary-soft-fg transition-[background-color] duration-150 ease-out hover:bg-primary-soft/70 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40">{t.open}</Link>
    </article>
  );
}
