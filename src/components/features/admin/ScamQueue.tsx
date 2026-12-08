"use client";

import { EmptyState } from "@/components/ui/EmptyState";
import { InfiniteList } from "@/components/ui/InfiniteList";
import { useApiList } from "@/hooks/useApiList";
import { formatDateTime, t } from "@/lib/i18n/format";
import { adminScamCopy as m } from "@/lib/i18n/copy/admin-scam";
import { scamCopy } from "@/lib/i18n/copy/scam";
import { decideScamReport, decideScamResponse } from "@/server/actions/scam.actions";
import type { ScamQueueItem, ScamResponseItem } from "@/types/scam";
import { ScamDecisionForm } from "./ScamDecisionForm";

// Staff scam queue (AC-M3-13, AC-M3-14, AC-M3-16, AC-M6-13): open reports oldest first with
// the evidence (short signed URLs) and a decision form; then open responses and appeals.
// Both are cursor lists (GET /api/admin/scam, /api/admin/scam/responses); a decided item
// leaves the list. A phone subject is never shown, only that it was a phone.
const REPORT = ["uphold", "dismiss"] as const;
const RESPONSE = ["accept", "reject"] as const;
const card = "flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4";

export function ScamQueue() {
  const reports = useApiList<ScamQueueItem>("/admin/scam");
  const responses = useApiList<ScamResponseItem>("/admin/scam/responses");
  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="scam-reports" className="flex flex-col gap-3">
        <h2 id="scam-reports" className="text-lg font-semibold text-fg">{m.reports}</h2>
        <InfiniteList list={reports} label={m.reports} pullToRefresh={false} empty={<EmptyState title={m.empty} />}
          renderItem={(r) => <ReportCard report={r} onDone={() => reports.remove(r.id)} />} />
      </section>
      <section aria-labelledby="scam-responses" className="flex flex-col gap-3">
        <h2 id="scam-responses" className="text-lg font-semibold text-fg">{m.responses}</h2>
        <InfiniteList list={responses} label={m.responses} pullToRefresh={false} empty={<EmptyState title={m.responsesEmpty} />}
          renderItem={(s) => (
            <article data-testid="scam-response-item" className={card}>
              <p className="font-semibold text-fg">{scamCopy.respondKinds[s.kind]} · {t(m.report, { id: s.reportId.slice(0, 8) })}</p>
              <p className="whitespace-pre-line text-fg">{s.body}</p>
              <ScamDecisionForm id={s.id} action={decideScamResponse} options={RESPONSE} onDone={() => responses.remove(s.id)} />
            </article>
          )} />
      </section>
    </div>
  );
}

function ReportCard({ report: r, onDone }: { report: ScamQueueItem; onDone: () => void }) {
  return (
    <article data-testid="scam-queue-item" className={card}>
      <p className="font-semibold text-fg">
        {t(m.subject, { subject: r.subjectKind === "phone" ? m.phoneSubject : `@${r.subjectHandle ?? "—"}` })} · {scamCopy.types[r.scamType]}
      </p>
      <p className="text-sm text-fg-muted"><time dateTime={r.createdAt}>{formatDateTime(r.createdAt)}</time></p>
      <p className="whitespace-pre-line text-fg">{r.description}</p>
      {r.evidenceUrls.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {r.evidenceUrls.map((url, i) => (
            <li key={url}>
              <a href={url} target="_blank" rel="noreferrer" className="block focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring">
                {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL */}
                <img src={url} alt={t(m.evidence, { n: i + 1 })} className="size-24 rounded-lg bg-surface-2 object-cover outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10" />
              </a>
            </li>
          ))}
        </ul>
      )}
      {r.isOwn ? <p className="text-sm text-fg-muted">{m.own}</p> : <ScamDecisionForm id={r.id} action={decideScamReport} options={REPORT} onDone={onDone} />}
    </article>
  );
}
