"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { teenCopy as m } from "@/lib/i18n/mn/teen";
import { reportsCopy } from "@/lib/i18n/mn/reports";
import { createReport } from "@/server/actions/reports.actions";

// Teen report (AC-M5-13): any report from a teen-space account, on a teen target or with
// reason minor_safety is urgent (set by the DB). Child safety is the first choice.
const REASONS = ["minor_safety", "harassment", "spam", "hate", "other"] as const;
type Target = "teen_post" | "teen_group" | "profile" | "message";

export function TeenReportButton({ targetType, targetId }: { targetType: Target; targetId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<(typeof REASONS)[number]>("minor_safety");
  const [status, setStatus] = useState<{ text: string; ok: boolean } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const res = await createReport({ targetType, targetId, reason });
    setStatus(res.ok ? { text: m.reportDone, ok: true } : { text: res.error.message, ok: false });
    if (res.ok) setOpen(false);
  }

  return (
    <div className="ml-auto">
      {!open && <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(true)}>{m.report}</Button>}
      {open && (
        <form onSubmit={submit} aria-label={m.reportTitle} className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col text-sm font-medium text-gray-900">
            {m.reportReason}
            <select value={reason} onChange={(e) => setReason(e.target.value as typeof reason)} className="min-h-11 rounded-lg border border-gray-400 bg-white px-2">
              {REASONS.map((r) => <option key={r} value={r}>{reportsCopy.reasons[r]}</option>)}
            </select>
          </label>
          <Button type="submit" size="sm" variant="danger">{m.reportSubmit}</Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>{m.cancel}</Button>
        </form>
      )}
      {status && <p role={status.ok ? "status" : "alert"} className="text-sm text-gray-900">{status.text}</p>}
    </div>
  );
}
