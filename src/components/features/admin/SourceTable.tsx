import { formatNumber } from "@/lib/i18n/format";
import { dashboardCopy as m } from "@/lib/i18n/mn/admin-content";
import type { SourceRow } from "@/types/admin";

// Visits and sign-ups per source (AC-M2-31), plus users without a source. Staff view:
// no folding of small counts (that rule is for the public stats page only).
export function SourceTable({ rows, noSource }: { rows: SourceRow[]; noSource: number }) {
  const c = m.sourceColumns;
  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white" tabIndex={0} role="region" aria-label={m.sources}>
      <table className="min-w-full text-left text-sm text-gray-900">
        <caption className="sr-only">{m.sources}</caption>
        <thead className="bg-gray-100">
          <tr>{[c.source, c.visits, c.signups].map((h) => <th key={h} scope="col" className="px-3 py-2 font-semibold">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.slug} className="border-t border-gray-200">
              <th scope="row" className="px-3 py-2 font-normal">{r.label} <span className="font-mono text-xs text-gray-700">{r.slug}</span></th>
              <td className="px-3 py-2">{formatNumber(r.visits)}</td>
              <td className="px-3 py-2">{formatNumber(r.signups)}</td>
            </tr>
          ))}
          <tr className="border-t border-gray-200">
            <th scope="row" className="px-3 py-2 font-normal">{m.noSource}</th>
            <td className="px-3 py-2">—</td>
            <td className="px-3 py-2">{formatNumber(noSource)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
