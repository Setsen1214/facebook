import { t } from "@/lib/i18n/format";
import { adminReportsCopy, dashboardCopy as m } from "@/lib/i18n/mn/admin-content";
import { ageParts, isOverdue, VERIFICATION_SLA_HOURS } from "@/lib/sla";
import type { AdminMetrics } from "@/types/admin";

// Oldest waiting item per queue with SLA breach marks (spec features M2 dashboard): urgent
// reports 12 h, verification 48 h. Breach is said in text, not by color alone.
const URGENT_SLA_HOURS = 12;

function age(since: string, now: Date) {
  const { days, hours } = ageParts(since, now);
  return t(m.oldest, { age: t(adminReportsCopy.age, { days, hours }) });
}

export function QueueAges({ queues, now = new Date() }: { queues: AdminMetrics["queues"]; now?: Date }) {
  const rows = [
    { key: "urgent", label: m.queueRows.urgent, since: queues.oldestUrgent, sla: URGENT_SLA_HOURS },
    { key: "normal", label: m.queueRows.normal, since: queues.oldestNormal, sla: null },
    { key: "verification", label: m.queueRows.verification, since: queues.oldestVerification, sla: VERIFICATION_SLA_HOURS },
  ];
  return (
    <ul className="flex flex-col gap-2" aria-label={m.queues}>
      {rows.map((r) => {
        const late = r.since !== null && r.sla !== null && isOverdue(r.since, now, r.sla);
        return (
          <li key={r.key} data-testid={`queue-${r.key}`} className="flex flex-wrap items-center gap-2 rounded-lg border border-gray-200 bg-white p-3 text-sm text-gray-900">
            <span className="font-medium">{r.label}</span>
            <span className="text-gray-700">{r.since ? age(r.since, now) : m.queueEmpty}</span>
            {late && <span className="rounded bg-amber-200 px-1.5 py-0.5 text-xs font-semibold text-amber-950">{m.breached}</span>}
          </li>
        );
      })}
    </ul>
  );
}
