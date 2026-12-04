import { auditCopy } from "@/lib/i18n/mn/admin";
import { formatDateTime } from "@/lib/i18n/format";
import type { AuditRow } from "@/server/db/queries/audit";

// Admin audit log table (AC-M1-18). Ids only, never PII. Scrolls sideways on phones.
const short = (id: string | null) => (id ? id.slice(0, 8) : "—");

export function AuditTable({ rows }: { rows: AuditRow[] }) {
  if (rows.length === 0) return <p className="text-gray-700">{auditCopy.empty}</p>;
  const c = auditCopy.columns;
  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white" tabIndex={0} role="region" aria-label={auditCopy.caption}>
      <table className="min-w-full text-left text-sm text-gray-900">
        <caption className="sr-only">{auditCopy.caption}</caption>
        <thead className="bg-gray-100">
          <tr>
            {[c.time, c.actor, c.action, c.target, c.details].map((h) => (
              <th key={h} scope="col" className="px-3 py-2 font-semibold">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-t border-gray-200 align-top">
              <td className="whitespace-nowrap px-3 py-2"><time dateTime={r.created_at}>{formatDateTime(r.created_at)}</time></td>
              <td className="px-3 py-2 font-mono" title={r.actor_id ?? undefined}>{r.actor_id ? short(r.actor_id) : auditCopy.system}</td>
              <td className="px-3 py-2 font-mono">{r.action}</td>
              <td className="px-3 py-2 font-mono">{r.target_type}:{short(r.target_id)}</td>
              <td className="px-3 py-2 font-mono text-xs break-all">{JSON.stringify(r.details)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
