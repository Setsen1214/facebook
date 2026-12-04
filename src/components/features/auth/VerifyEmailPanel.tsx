"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { useActionForm } from "@/hooks/useActionForm";
import { useCooldown } from "@/hooks/useCooldown";
import { authCopy } from "@/lib/i18n/mn/auth";
import { resendVerification } from "@/server/actions/auth-password.actions";
import { FormAlert } from "./FormAlert";

// Verify-email (spec M1 UI, AC-M1-06 resend prompt). The address typed at register is kept
// in sessionStorage only (never in the URL). The page refreshes every few seconds: once the
// link was opened in this browser, the proxy sees the session and redirects home.

export const PENDING_EMAIL_KEY = "pending_email";
const RESEND_COOLDOWN_SEC = 60;
const POLL_MS = 5000;

export function VerifyEmailPanel() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const cooldown = useCooldown(RESEND_COOLDOWN_SEC);
  const f = useActionForm(resendVerification, { onSuccess: () => cooldown.start(RESEND_COOLDOWN_SEC) });

  useEffect(() => {
    // Reading sessionStorage needs the browser, so it happens after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEmail(sessionStorage.getItem(PENDING_EMAIL_KEY) ?? "");
    const timer = setInterval(() => router.refresh(), POLL_MS);
    return () => clearInterval(timer);
  }, [router]);

  return (
    <div className="flex flex-col gap-3">
      <p className="text-gray-900">{authCopy.verifyBody}</p>
      <p className="text-sm text-gray-700">{authCopy.verifyAutoRedirect}</p>
      <form action={f.formAction} className="flex flex-col gap-2">
        <input type="hidden" name="email" value={email} />
        <FormAlert message={f.formError} />
        <FormAlert tone="success" message={f.result?.ok ? authCopy.resendSent : null} />
        <Button type="submit" variant="secondary" loading={f.pending} disabled={!email || cooldown.remaining > 0}>
          {authCopy.resend}
        </Button>
        {cooldown.remaining > 0 && (
          <p className="text-sm text-gray-700">{authCopy.resendIn.replace("{seconds}", String(cooldown.remaining))}</p>
        )}
      </form>
    </div>
  );
}
