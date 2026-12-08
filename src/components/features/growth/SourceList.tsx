import { t } from "@/lib/i18n/format";
import { sourcesCopy } from "@/lib/i18n/copy/growth";
import type { SourceRow } from "@/server/db/queries/growth";

// Sources table with a QR download per row (admin, AC-M1-27). Scrolls sideways on phones.
const KINDS: Record<string, string> = sourcesCopy.kinds;

export function SourceList({ rows }: { rows: SourceRow[] }) {
  if (rows.length === 0) return <p className="text-fg-muted">{sourcesCopy.empty}</p>;
  const c = sourcesCopy.columns;
  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-surface" tabIndex={0} role="region" aria-label={sourcesCopy.listTitle}>
      <table className="min-w-full text-left text-sm text-fg">
        <caption className="sr-only">{sourcesCopy.listTitle}</caption>
        <thead className="bg-surface-2">
          <tr>
            {[c.label, c.slug, c.kind, c.active, c.qr].map((h) => <th key={h} scope="col" className="px-3 py-2 font-semibold">{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-t border-line">
              <td className="px-3 py-2">{r.label}</td>
              <td className="px-3 py-2 font-mono">{r.slug}</td>
              <td className="px-3 py-2">{KINDS[r.kind] ?? r.kind}</td>
              <td className="px-3 py-2">{r.active ? sourcesCopy.active : sourcesCopy.inactive}</td>
              <td className="px-3 py-2">
                <a href={`/api/admin/sources/${r.id}/qr`} download className="inline-flex min-h-11 items-center rounded-full bg-primary-soft px-4 text-sm font-semibold text-primary-soft-fg transition-[background-color] duration-150 ease-out hover:bg-primary-soft/70 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40">
                  {sourcesCopy.downloadQr}
                  <span className="sr-only">{t(sourcesCopy.downloadQrFor, { label: r.label })}</span>
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
