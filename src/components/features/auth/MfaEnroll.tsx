"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { useActionForm } from "@/hooks/useActionForm";
import { authCopy } from "@/lib/i18n/mn/auth";
import { mfaCopy } from "@/lib/i18n/mn/mfa";
import { startMfaEnroll, verifyMfaEnroll } from "@/server/actions/mfa.actions";
import type { EnrollData } from "@/server/services/mfa.service";
import { FormAlert } from "./FormAlert";
import { MfaCodeField } from "./MfaCodeField";

// TOTP enrolment (AC-M1-15): QR code plus the secret as text (screen readers, no camera),
// then the first code. On success a full navigation to `next` (session is now AAL2).
export function MfaEnroll({ next }: { next: string }) {
  const [enroll, setEnroll] = useState<EnrollData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const started = useRef(false);
  const f = useActionForm(verifyMfaEnroll, { onSuccess: () => window.location.assign(next) });

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void startMfaEnroll().then((r) => (r.ok ? setEnroll(r.data) : setLoadError(r.error.message)));
  }, []);

  return (
    <section className="flex flex-col gap-3" aria-labelledby="mfa-enroll-title" aria-busy={!enroll && !loadError}>
      <h2 id="mfa-enroll-title" className="text-lg font-semibold text-gray-900">{mfaCopy.enrollTitle}</h2>
      <p className="text-sm text-gray-700">{mfaCopy.enrollBody}</p>
      <FormAlert message={loadError} />
      {!enroll && !loadError && <p role="status" className="text-sm text-gray-700">{mfaCopy.loading}</p>}
      {enroll && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element -- data: SVG from Supabase Auth */}
          <img src={enroll.qrCode} alt={mfaCopy.qrAlt} width={192} height={192} className="self-center bg-white p-2" />
          <p className="text-sm text-gray-900">
            {mfaCopy.secretLabel} <code className="break-all font-mono" data-testid="totp-secret">{enroll.secret}</code>
          </p>
          <form action={f.formAction} noValidate className="flex flex-col gap-3">
            <FormAlert message={f.formError} />
            <input type="hidden" name="factorId" value={enroll.factorId} />
            <MfaCodeField error={f.fieldError("code")} />
            <Button type="submit" loading={f.pending} fullWidth>
              {f.pending ? authCopy.pending : mfaCopy.submit}
            </Button>
          </form>
        </>
      )}
    </section>
  );
}
