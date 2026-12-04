"use client";

import { Card } from "@/components/ui/Card";
import { SkeletonList } from "@/components/ui/Skeleton";
import { useStats } from "@/hooks/useStats";
import { formatDateTime, formatNumber, t } from "@/lib/i18n/format";
import { statsCopy } from "@/lib/i18n/mn/stats";

// Live public stats (AC-M1-26): totals and per-source counts, polled every 10 seconds.
// The region is polite so screen readers hear updates without focus moving.
const TOTALS = [
  { key: "users", label: statsCopy.users },
  { key: "verified", label: statsCopy.verified },
  { key: "waitlist", label: statsCopy.waitlist },
] as const;

export function StatsPanel() {
  const { stats, failed } = useStats();
  if (!stats) {
    return failed ? <p role="alert" className="text-red-700">{statsCopy.error}</p> : <SkeletonList rows={3} />;
  }
  return (
    <div aria-live="polite" className="flex flex-col gap-4">
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {TOTALS.map((item) => (
          <div key={item.key} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
            <dt className="text-sm text-gray-700">{item.label}</dt>
            <dd className="text-3xl font-bold text-gray-900" data-testid={`stat-${item.key}`}>{formatNumber(stats[item.key])}</dd>
          </div>
        ))}
      </dl>
      <Card title={statsCopy.perSourceTitle}>
        <p className="mb-2 text-sm text-gray-700">{statsCopy.perSourceHint}</p>
        {stats.perSource.length === 0 ? (
          <p className="text-gray-800">{statsCopy.empty}</p>
        ) : (
          <ul className="divide-y divide-gray-200">
            {stats.perSource.map((row, i) => (
              <li key={`${i}-${row.label}`} className="flex min-h-11 items-center justify-between gap-3">
                <span className="text-gray-900">{row.label}</span>
                <span className="font-semibold text-gray-900">{formatNumber(row.count)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
      {failed && <p role="alert" className="text-sm text-red-700">{statsCopy.error}</p>}
      <p className="text-sm text-gray-700">{t(statsCopy.updatedAt, { time: formatDateTime(stats.updatedAt) })}</p>
    </div>
  );
}
