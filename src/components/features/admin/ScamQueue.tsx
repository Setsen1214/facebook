import { EmptyState } from "@/components/ui/EmptyState";
import { formatDateTime, t } from "@/lib/i18n/format";
import { adminScamCopy as m } from "@/lib/i18n/mn/admin-scam";
import { scamCopy } from "@/lib/i18n/mn/scam";
import { decideScamReport, decideScamResponse } from "@/server/actions/scam.actions";
import type { ScamQueueItem, ScamResponseItem } from "@/types/scam";
import { ScamDecisionForm } from "./ScamDecisionForm";

// Staff scam queue (AC-M3-13, AC-M3-14, AC-M3-16): open reports oldest first with the
// evidence (short signed URLs) and a decision form; then open responses and appeals.
// A phone subject is never shown, only that it was a phone.
const REPORT = ["uphold", "dismiss"] as const;
const RESPONSE = ["accept", "reject"] as const;
const card = "flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4";

export function ScamQueue({ reports, responses }: { reports: ScamQueueItem[]; responses: ScamResponseItem[] }) {
  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="scam-reports" className="flex flex-col gap-3">
        <h2 id="scam-reports" className="text-lg font-semibold text-gray-900">{m.reports}</h2>
        {reports.length === 0 ? <EmptyState title={m.empty} /> : reports.map((r) => (
          <article key={r.id} data-testid="scam-queue-item" className={card}>
            <p className="font-semibold text-gray-900">
              {t(m.subject, { subject: r.subjectKind === "phone" ? m.phoneSubject : `@${r.subjectHandle ?? "—"}` })} · {scamCopy.types[r.scamType]}
            </p>
            <p className="text-sm text-gray-700"><time dateTime={r.createdAt}>{formatDateTime(r.createdAt)}</time></p>
            <p className="whitespace-pre-line text-gray-900">{r.description}</p>
            {r.evidenceUrls.length > 0 && (
              <ul className="flex flex-wrap gap-2">
                {r.evidenceUrls.map((url, i) => (
                  <li key={url}>
                    <a href={url} target="_blank" rel="noreferrer" className="block focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500">
                      {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL */}
                      <img src={url} alt={t(m.evidence, { n: i + 1 })} className="size-24 rounded-lg bg-gray-100 object-cover" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
            {r.isOwn ? <p className="text-sm text-gray-700">{m.own}</p> : <ScamDecisionForm id={r.id} action={decideScamReport} options={REPORT} />}
          </article>
        ))}
      </section>
      <section aria-labelledby="scam-responses" className="flex flex-col gap-3">
        <h2 id="scam-responses" className="text-lg font-semibold text-gray-900">{m.responses}</h2>
        {responses.length === 0 ? <EmptyState title={m.responsesEmpty} /> : responses.map((s) => (
          <article key={s.id} data-testid="scam-response-item" className={card}>
            <p className="font-semibold text-gray-900">{scamCopy.respondKinds[s.kind]} · {t(m.report, { id: s.reportId.slice(0, 8) })}</p>
            <p className="whitespace-pre-line text-gray-900">{s.body}</p>
            <ScamDecisionForm id={s.id} action={decideScamResponse} options={RESPONSE} />
          </article>
        ))}
      </section>
    </div>
  );
}
