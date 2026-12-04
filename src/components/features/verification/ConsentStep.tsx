"use client";

import { useRouter } from "next/navigation";
import { FormAlert } from "@/components/features/auth/FormAlert";
import { Button } from "@/components/ui/Button";
import { useActionForm } from "@/hooks/useActionForm";
import { verificationCopy as t } from "@/lib/i18n/mn/verification";
import { startVerification } from "@/server/actions/verification.actions";

// Consent before any upload (AC-M1-30, spec 6.1 `id_verification`). Unchecked by default.
export function ConsentStep({ title = t.consentTitle }: { title?: string }) {
  const router = useRouter();
  const f = useActionForm(startVerification, { onSuccess: () => router.refresh() });
  const error = f.fieldError("consent");
  return (
    <form action={f.formAction} noValidate className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
      <p className="text-gray-800">{t.consentBody}</p>
      <FormAlert message={f.formError} />
      <div className="flex items-start gap-3">
        <input id="verify-consent" type="checkbox" name="consent" required
          aria-invalid={error ? true : undefined} aria-describedby="verify-consent-error"
          className="mt-1 size-5 shrink-0 accent-blue-700" />
        <label htmlFor="verify-consent" className="text-sm text-gray-900">{t.consentLabel}</label>
      </div>
      <p id="verify-consent-error" aria-live="polite" className="text-sm text-red-700">{error ?? ""}</p>
      <Button type="submit" loading={f.pending}>{t.continue}</Button>
    </form>
  );
}
