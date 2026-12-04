import { MetricCard } from "@/components/features/admin/MetricCard";
import { QueueAges } from "@/components/features/admin/QueueAges";
import { SourceTable } from "@/components/features/admin/SourceTable";
import { AdminShell } from "@/components/layout/AdminShell";
import { formatNumber } from "@/lib/i18n/format";
import { dashboardCopy as m } from "@/lib/i18n/mn/admin-content";
import { getMetrics } from "@/server/services/admin-metrics.service";
import type { ReturnRate } from "@/types/admin";

// /admin dashboard (AC-M2-31): moderators and admins. Numbers from admin_metrics() (demo
// data excluded), each with its definition; queue ages with SLA marks.
const pct = (r: ReturnRate) => (r.rate === null ? m.noData : `${Math.round(r.rate * 1000) / 10}% (${r.returned}/${r.eligible})`);

export default async function AdminHomePage() {
  const res = await getMetrics().catch(() => null);
  return (
    <AdminShell>
      <h1 className="mb-4 text-2xl font-bold text-gray-900">{m.title}</h1>
      {!res?.ok ? (
        res && <p role="alert" className="text-gray-900">{res.error.message}</p>
      ) : (
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard testId="metric-users" {...m.users} value={formatNumber(res.data.users)} />
            <MetricCard testId="metric-verified" {...m.verified} value={formatNumber(res.data.verified)} />
            <MetricCard testId="metric-today" {...m.signupsToday} value={formatNumber(res.data.signupsToday)} />
            <MetricCard testId="metric-week" {...m.signups7d} value={formatNumber(res.data.signups7d)} />
            <MetricCard testId="metric-d1" {...m.d1} value={pct(res.data.d1)} />
            <MetricCard testId="metric-d7" {...m.d7} value={pct(res.data.d7)} />
            <MetricCard testId="metric-posts" {...m.postsPerUser} value={res.data.postsPerActiveUserWeek === null ? m.noData : String(res.data.postsPerActiveUserWeek)} />
            <MetricCard testId="metric-reports" {...m.openReports} value={formatNumber(res.data.openReports)} />
          </div>
          <section aria-labelledby="sources-title" className="flex flex-col gap-2">
            <h2 id="sources-title" className="text-lg font-semibold text-gray-900">{m.sources}</h2>
            <SourceTable rows={res.data.perSource} noSource={res.data.noSource} />
          </section>
          <section aria-labelledby="queues-title" className="flex flex-col gap-2">
            <h2 id="queues-title" className="text-lg font-semibold text-gray-900">{m.queues}</h2>
            <QueueAges queues={res.data.queues} />
          </section>
        </div>
      )}
    </AdminShell>
  );
}
