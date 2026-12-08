import { formatDateTime, t } from "@/lib/i18n/format";
import { newsCopy as m } from "@/lib/i18n/copy/news";
import type { Correction } from "@/types/news";

// Corrections history (AC-M4-04): every edit after publish with its date and summary,
// newest first. Shown to every reader, collapsible, never editable.
export function CorrectionsHistory({ corrections }: { corrections: Correction[] }) {
  return (
    <details className="rounded-2xl border border-line bg-surface p-4" open={corrections.length > 0} data-testid="corrections">
      <summary className="min-h-11 cursor-pointer text-lg font-semibold text-fg">
        {t(m.correctionsCount, { n: corrections.length })}
      </summary>
      {corrections.length === 0 ? (
        <p className="mt-2 text-fg-muted">{m.correctionsEmpty}</p>
      ) : (
        <ol className="mt-2 flex flex-col gap-3">
          {corrections.map((c) => (
            <li key={c.id} className="flex flex-col gap-0.5 border-l-4 border-warning pl-3">
              <time dateTime={c.correctedAt} className="text-sm font-medium text-fg-muted">{formatDateTime(c.correctedAt)}</time>
              <p className="text-fg">{c.summary}</p>
            </li>
          ))}
        </ol>
      )}
    </details>
  );
}
