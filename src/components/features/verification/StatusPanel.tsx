import { ConsentStep } from "@/components/features/verification/ConsentStep";
import { VerifiedBadge } from "@/components/ui/VerifiedBadge";
import { verificationCopy as t, type RejectReason } from "@/lib/i18n/mn/verification";
import type { VerificationStatus } from "@/types/verification";

// Status after submit: pending, approved, rejected (reason + resubmit), locked, not Main.
function reasonText(code: string | null, note: string | null): string {
  const base = code && code in t.reasons ? t.reasons[code as RejectReason] : t.reasons.other;
  return note ? `${base} ${note}` : base;
}

export function StatusPanel({ status }: { status: VerificationStatus }) {
  switch (status.state) {
    case "pending":
      return <Panel title={t.pendingTitle} body={t.pendingBody} />;
    case "approved":
      return <Panel title={t.approvedTitle} body={t.approvedBody} badge />;
    case "locked":
      return <Panel title={t.lockedTitle} body={t.lockedBody} />;
    case "not_main":
      return <Panel title={t.title} body={t.notMain} />;
    case "rejected":
      return (
        <div className="flex flex-col gap-4">
          <Panel title={t.rejectedTitle} body={`${t.rejectedReason}: ${reasonText(status.reasonCode, status.reasonNote)}`} />
          <ConsentStep title={t.resubmit} />
        </div>
      );
    default:
      return null;
  }
}

function Panel({ title, body, badge = false }: { title: string; body: string; badge?: boolean }) {
  return (
    <section role="status" className="flex flex-col gap-2 rounded-xl border border-gray-200 bg-white p-4">
      <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900">
        {title} {badge && <VerifiedBadge />}
      </h2>
      <p className="text-gray-800">{body}</p>
    </section>
  );
}
