"use client";

import { Button } from "@/components/ui/Button";
import { useActionForm } from "@/hooks/useActionForm";
import { authCopy } from "@/lib/i18n/mn/auth";
import { mfaCopy } from "@/lib/i18n/mn/mfa";
import { verifyMfaChallenge } from "@/server/actions/mfa.actions";
import { FormAlert } from "./FormAlert";
import { MfaCodeField } from "./MfaCodeField";

// TOTP challenge for a session at AAL1 (AC-M1-15). On success a full navigation to `next`,
// so the proxy sees the upgraded (AAL2) session cookies.
export function MfaChallenge({ next }: { next: string }) {
  const f = useActionForm(verifyMfaChallenge, { onSuccess: () => window.location.assign(next) });
  return (
    <form action={f.formAction} noValidate className="flex flex-col gap-3" aria-labelledby="mfa-challenge-title">
      <h2 id="mfa-challenge-title" className="text-lg font-semibold text-gray-900">{mfaCopy.challengeTitle}</h2>
      <p className="text-sm text-gray-700">{mfaCopy.challengeBody}</p>
      <FormAlert message={f.formError} />
      <MfaCodeField error={f.fieldError("code")} />
      <Button type="submit" loading={f.pending} fullWidth>
        {f.pending ? authCopy.pending : mfaCopy.submit}
      </Button>
    </form>
  );
}
