"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormAlert } from "@/components/features/auth/FormAlert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useActionForm } from "@/hooks/useActionForm";
import { verificationCopy } from "@/lib/i18n/mn/verification";
import { reviewCopy as t } from "@/lib/i18n/mn/verification-admin";
import { decideVerification } from "@/server/actions/verification.actions";

// Approve (with the register number, hashed on the server) or reject with a reason code
// (AC-M1-34..37). The number field never autocompletes or keeps a value after submit.
const REASONS = ["blurry", "mismatch", "expired", "other"] as const;

export function DecisionForm({ requestId }: { requestId: string }) {
  const router = useRouter();
  const [decision, setDecision] = useState<"approve" | "reject">("approve");
  const f = useActionForm(decideVerification, { onSuccess: () => router.push("/admin/verification") });
  return (
    <form action={f.formAction} noValidate className="flex flex-col gap-3">
      <input type="hidden" name="requestId" value={requestId} />
      <FormAlert message={f.formError} />
      <fieldset className="flex flex-wrap gap-4">
        <legend className="mb-1 text-sm font-medium text-gray-900">{t.decision}</legend>
        {(["approve", "reject"] as const).map((d) => (
          <label key={d} className="flex min-h-11 items-center gap-2 text-gray-900">
            <input type="radio" name="decision" value={d} checked={decision === d} onChange={() => setDecision(d)} className="size-5 accent-blue-700" />
            {d === "approve" ? t.approve : t.reject}
          </label>
        ))}
      </fieldset>
      {decision === "approve" ? (
        <Input label={t.registerNumber} name="registerNumber" hint={t.registerHint} required autoComplete="off"
          autoCapitalize="characters" spellCheck={false} maxLength={20} error={f.fieldError("registerNumber")} />
      ) : (
        <>
          <div className="flex flex-col gap-1">
            <label htmlFor="reason-code" className="text-sm font-medium text-gray-900">{t.reasonCode}</label>
            <select id="reason-code" name="reasonCode" defaultValue="" aria-describedby="reason-code-error"
              className="min-h-11 rounded-lg border border-gray-500 bg-white px-3 text-gray-900">
              <option value="" disabled>—</option>
              {REASONS.map((r) => <option key={r} value={r}>{verificationCopy.reasons[r]}</option>)}
            </select>
            <p id="reason-code-error" aria-live="polite" className="text-sm text-red-700">{f.fieldError("reasonCode") ?? ""}</p>
          </div>
          <Input label={t.reasonNote} name="reasonNote" maxLength={500} error={f.fieldError("reasonNote")} />
        </>
      )}
      <Button type="submit" loading={f.pending} variant={decision === "reject" ? "danger" : "primary"}>{t.submitDecision}</Button>
    </form>
  );
}
