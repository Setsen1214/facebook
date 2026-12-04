"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormAlert } from "@/components/features/auth/FormAlert";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { useActionForm } from "@/hooks/useActionForm";
import { adminReportsCopy as m } from "@/lib/i18n/mn/admin-content";
import { decideReport } from "@/server/actions/admin-content.actions";

// Staff decision (AC-M2-21): uphold or dismiss with a required reason; upholding may hide
// or remove a post, comment or business. The author sees the reason on the item and gets
// a notification; the DB writes the audit and moderation_actions rows.
export function ReportDecisionForm({ reportId, canModerate }: { reportId: string; canModerate: boolean }) {
  const router = useRouter();
  const [decision, setDecision] = useState<"uphold" | "dismiss">("uphold");
  const f = useActionForm(decideReport, { onSuccess: () => router.push("/admin/reports") });
  return (
    <form action={f.formAction} noValidate className="flex flex-col gap-3">
      <input type="hidden" name="id" value={reportId} />
      <FormAlert message={f.formError} />
      <fieldset className="flex flex-wrap gap-4">
        <legend className="mb-1 text-sm font-medium text-gray-900">{m.decision}</legend>
        {(["uphold", "dismiss"] as const).map((d) => (
          <label key={d} className="flex min-h-11 items-center gap-2 text-gray-900">
            <input type="radio" name="decision" value={d} checked={decision === d} onChange={() => setDecision(d)} className="size-5 accent-blue-700" />
            {m[d]}
          </label>
        ))}
      </fieldset>
      {canModerate && decision === "uphold" && (
        <div className="flex flex-col gap-1">
          <label htmlFor="content-action" className="text-sm font-medium text-gray-900">{m.contentAction}</label>
          <select id="content-action" name="contentAction" defaultValue="" className="min-h-11 rounded-lg border border-gray-500 bg-white px-3 text-gray-900">
            <option value="">{m.none}</option>
            <option value="hide">{m.hide}</option>
            <option value="remove">{m.remove}</option>
          </select>
        </div>
      )}
      <Textarea label={m.reason} name="reason" required maxLength={500} rows={3} error={f.fieldError("reason")} />
      <Button type="submit" loading={f.pending}>{m.submit}</Button>
    </form>
  );
}
