import { adminReportsCopy as m } from "@/lib/i18n/copy/admin-content";

// The content as it was when reported (post/comment body, or the last 20 messages).
// Rendered as plain text only (AC-M2-28); image paths are not shown.
type Item = { body?: unknown };
const text = (x: Item) => (typeof x.body === "string" ? x.body : "");

export function ReportSnapshot({ snapshot }: { snapshot: unknown }) {
  const items: Item[] = Array.isArray(snapshot) ? snapshot : snapshot && typeof snapshot === "object" ? [snapshot as Item] : [];
  const bodies = items.map(text).filter(Boolean);
  return (
    <section aria-labelledby="snapshot-title" className="rounded-xl border border-line bg-surface p-3">
      <h2 id="snapshot-title" className="mb-2 font-semibold text-fg">{m.snapshot}</h2>
      {bodies.length === 0 ? (
        <p className="text-sm text-fg-muted">{m.noSnapshot}</p>
      ) : (
        <ol className="flex flex-col gap-1 text-sm text-fg">
          {bodies.map((b, i) => <li key={i} className="whitespace-pre-wrap break-words rounded bg-canvas p-2">{b}</li>)}
        </ol>
      )}
    </section>
  );
}
