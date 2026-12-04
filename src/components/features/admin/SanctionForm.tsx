"use client";

import { useState } from "react";
import { FormAlert } from "@/components/features/auth/FormAlert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { useActionForm } from "@/hooks/useActionForm";
import { adminUsersCopy as m } from "@/lib/i18n/mn/admin-users";
import { sanctionUser } from "@/server/actions/admin-users.actions";
import { SANCTION_REASON_CODES } from "@/server/validators/admin-users.schema";

// Suspend (optional end date) or ban (no end) with a reason the user sees at login
// (AC-M2-29). Audited on the server.
export function SanctionForm({ userId, onDone }: { userId: string; onDone: () => void }) {
  const [kind, setKind] = useState<"suspend" | "ban">("suspend");
  const f = useActionForm(sanctionUser, { onSuccess: onDone });
  return (
    <form action={f.formAction} noValidate className="flex flex-col gap-3">
      <input type="hidden" name="userId" value={userId} />
      <FormAlert message={f.formError} />
      <fieldset className="flex flex-wrap gap-4">
        <legend className="sr-only">{m.sanctionSection}</legend>
        {(["suspend", "ban"] as const).map((k) => (
          <label key={k} className="flex min-h-11 items-center gap-2 text-gray-900">
            <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} className="size-5 accent-blue-700" />
            {m.kinds[k]}
          </label>
        ))}
      </fieldset>
      <div className="flex flex-col gap-1">
        <label htmlFor="reason-code" className="text-sm font-medium text-gray-900">{m.reasonCode}</label>
        <select id="reason-code" name="reasonCode" defaultValue="other" className="min-h-11 rounded-lg border border-gray-500 bg-white px-3 text-gray-900">
          {SANCTION_REASON_CODES.map((c) => <option key={c} value={c}>{m.reasonCodes[c]}</option>)}
        </select>
      </div>
      <Textarea label={m.reason} name="reason" required maxLength={500} rows={2} error={f.fieldError("reason")} />
      {kind === "suspend" && <Input label={m.endsAt} name="endsAt" type="datetime-local" error={f.fieldError("endsAt")} />}
      <Button type="submit" variant="danger" loading={f.pending}>{m.sanctionSubmit}</Button>
    </form>
  );
}
