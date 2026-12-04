"use client";

import { useState } from "react";
import { FormAlert } from "@/components/features/auth/FormAlert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useActionForm } from "@/hooks/useActionForm";
import { authCopy } from "@/lib/i18n/mn/auth";
import { growthCopy } from "@/lib/i18n/mn/growth";
import { submitWaitlist } from "@/server/actions/growth.actions";

// Waitlist (AC-M1-23, AC-M1-21): email plus the `waitlist` consent. A known email gets the
// same success answer. Rate limited per IP (message with minutes left).
export function WaitlistForm() {
  const [done, setDone] = useState(false);
  const f = useActionForm(submitWaitlist, { onSuccess: () => setDone(true) });
  if (done) return <FormAlert tone="success" message={growthCopy.success} />;
  return (
    <form action={f.formAction} noValidate className="flex flex-col gap-3">
      <FormAlert message={f.formError} />
      <Input label={growthCopy.emailLabel} name="email" type="email" autoComplete="email" required
        defaultValue={f.lastValue("email")} error={f.fieldError("email")} />
      <div className="flex min-h-11 items-start gap-3">
        <input id="waitlist-consent" name="consent" type="checkbox" required className="mt-1 size-5 shrink-0 accent-blue-700"
          aria-invalid={Boolean(f.fieldError("consent"))} aria-describedby={f.fieldError("consent") ? "waitlist-consent-error" : undefined} />
        <label htmlFor="waitlist-consent" className="text-sm text-gray-900">{growthCopy.consent}</label>
      </div>
      {f.fieldError("consent") && <p id="waitlist-consent-error" className="text-sm text-red-700">{f.fieldError("consent")}</p>}
      <Button type="submit" loading={f.pending} fullWidth>{f.pending ? authCopy.pending : growthCopy.submit}</Button>
    </form>
  );
}
