"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Textarea } from "@/components/ui/Textarea";
import { reportsCopy as m } from "@/lib/i18n/mn/reports";
import { createReport } from "@/server/actions/reports.actions";
import { REPORT_REASONS } from "@/server/validators/reports.schema";
import type { ReportReason, ReportTarget } from "@/types/report";

// Report a post, comment, profile, business or message (AC-M2-19, AC-M2-25): a reason is
// required, a note is optional. A message report makes the server attach the last 20
// messages for staff. Rate limited to 10 per hour (RATE_LIMITED shows the message).
export type ReportDialogProps = { targetType: ReportTarget; targetId: string; onClose: () => void };

export function ReportDialog({ targetType, targetId, onClose }: ReportDialogProps) {
  const [reason, setReason] = useState<ReportReason | "">("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);

  async function submit() {
    if (!reason) return setError(m.reasonRequired);
    setPending(true);
    const res = await createReport({ targetType, targetId, reason, note });
    setPending(false);
    if (res.ok) setSent(true);
    else setError(res.error.fields?.reason ?? res.error.fields?.note ?? res.error.message);
  }

  return (
    <Modal open onClose={onClose} title={m.title}>
      {sent ? (
        <p role="status" className="text-gray-900">{m.sent}</p>
      ) : (
        <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
          <fieldset className="flex flex-col gap-1" aria-describedby={error ? "report-error" : undefined}>
            <legend className="mb-1 text-sm font-medium text-gray-900">{m.reason}</legend>
            {REPORT_REASONS.map((r) => (
              <label key={r} className="flex min-h-11 items-center gap-3 text-gray-900">
                <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)} className="size-5" />
                {m.reasons[r]}
              </label>
            ))}
          </fieldset>
          <Textarea label={m.note} value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} />
          {error && <p id="report-error" role="alert" className="text-sm text-red-700">{error}</p>}
          <Button type="submit" loading={pending}>{m.submit}</Button>
        </form>
      )}
    </Modal>
  );
}
