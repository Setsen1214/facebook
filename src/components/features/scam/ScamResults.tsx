import { Badge } from "@/components/ui/Badge";
import { formatDate, t } from "@/lib/i18n/format";
import { marketCopy } from "@/lib/i18n/mn/market";
import { scamCopy as m } from "@/lib/i18n/mn/scam";
import type { ScamMatch } from "@/types/scam";

// Upheld reports only (AC-M3-11): username, type, decision date and summary, and the
// accused's response or appeal when there is one. Never reporter, phone or evidence. No
// match is a neutral message, never "safe" (AC-M3-12).
export function ScamResults({ matches }: { matches: ScamMatch[] }) {
  if (matches.length === 0) {
    return <p role="status" className="rounded-lg bg-gray-100 p-3 text-gray-900">{m.noMatch}</p>;
  }
  return (
    <section aria-labelledby="scam-results" className="flex flex-col gap-2">
      <h2 id="scam-results" className="font-semibold text-gray-900" role="status">{m.results}: {matches.length}</h2>
      <ul className="flex flex-col gap-2">
        {matches.map((s) => (
          <li key={s.id} data-testid="scam-match" className="flex flex-col gap-1 rounded-xl border border-gray-200 bg-white p-4">
            <p className="flex flex-wrap items-center gap-2 font-semibold text-gray-900">
              {s.username ? `@${s.username}` : m.subjectKinds.phone}
              <Badge tone="danger">{m.types[s.type]}</Badge>
              {s.isDemo && <Badge tone="warning">{marketCopy.demo}</Badge>}
            </p>
            {s.date && <p className="text-sm text-gray-700">{t(m.decidedOn, { date: formatDate(s.date) })}</p>}
            {s.decisionSummary && <p className="text-gray-900">{s.decisionSummary}</p>}
            {s.response && (
              <div className="rounded-lg bg-blue-50 p-3">
                <p className="text-sm font-medium text-blue-950">{m.response}</p>
                <p className="whitespace-pre-line text-gray-900">{s.response}</p>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
