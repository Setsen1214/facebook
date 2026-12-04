import { adminReportsCopy as m } from "@/lib/i18n/mn/admin-content";

// The content as it was when reported (post/comment body, or the last 20 messages).
// Rendered as plain text only (AC-M2-28); image paths are not shown.
type Item = { body?: unknown };
const text = (x: Item) => (typeof x.body === "string" ? x.body : "");

export function ReportSnapshot({ snapshot }: { snapshot: unknown }) {
  const items: Item[] = Array.isArray(snapshot) ? snapshot : snapshot && typeof snapshot === "object" ? [snapshot as Item] : [];
  const bodies = items.map(text).filter(Boolean);
  return (
    <section aria-labelledby="snapshot-title" className="rounded-lg border border-gray-200 bg-white p-3">
      <h2 id="snapshot-title" className="mb-2 font-semibold text-gray-900">{m.snapshot}</h2>
      {bodies.length === 0 ? (
        <p className="text-sm text-gray-700">{m.noSnapshot}</p>
      ) : (
        <ol className="flex flex-col gap-1 text-sm text-gray-900">
          {bodies.map((b, i) => <li key={i} className="whitespace-pre-wrap break-words rounded bg-gray-50 p-2">{b}</li>)}
        </ol>
      )}
    </section>
  );
}
