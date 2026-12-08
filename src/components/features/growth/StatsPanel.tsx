"use client";

import { Card } from "@/components/ui/Card";
import { SkeletonList } from "@/components/ui/Skeleton";
import { useStats } from "@/hooks/useStats";
import { formatDateTime, formatNumber, t } from "@/lib/i18n/format";
import { statsCopy } from "@/lib/i18n/copy/stats";

// Live public stats (AC-M1-26): totals and per-source counts, polled every 10 seconds.
// The region is polite so screen readers hear updates without focus moving.
const totals = () => [
  { key: "users", label: statsCopy.users },
  { key: "verified", label: statsCopy.verified },
  { key: "waitlist", label: statsCopy.waitlist },
] as const;

export function StatsPanel() {
  const { stats, failed } = useStats();
  if (!stats) {
    return failed ? <p role="alert" className="text-danger">{statsCopy.error}</p> : <SkeletonList rows={3} />;
  }
  return (
    <div aria-live="polite" className="flex flex-col gap-4">
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {totals().map((item) => (
          <div key={item.key} className="rounded-2xl border border-line bg-surface p-4">
            <dt className="text-sm text-fg-muted">{item.label}</dt>
            <dd className="text-3xl font-bold text-fg" data-testid={`stat-${item.key}`}>{formatNumber(stats[item.key])}</dd>
          </div>
        ))}
      </dl>
      <Card title={statsCopy.perSourceTitle}>
        <p className="mb-2 text-sm text-fg-muted">{statsCopy.perSourceHint}</p>
        {stats.perSource.length === 0 ? (
          <p className="text-fg">{statsCopy.empty}</p>
        ) : (
          <ul className="divide-y divide-line">
            {stats.perSource.map((row, i) => (
              <li key={`${i}-${row.label}`} className="flex min-h-11 items-center justify-between gap-3">
                <span className="text-fg">{row.label}</span>
                <span className="font-semibold text-fg">{formatNumber(row.count)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
      {failed && <p role="alert" className="text-sm text-danger">{statsCopy.error}</p>}
      <p className="text-sm text-fg-muted">{t(statsCopy.updatedAt, { time: formatDateTime(stats.updatedAt) })}</p>
    </div>
  );
}
