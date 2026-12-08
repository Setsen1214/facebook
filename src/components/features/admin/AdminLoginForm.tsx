"use client";

import { useState } from "react";
import { MfaChallenge } from "@/components/features/auth/MfaChallenge";
import { MfaEnroll } from "@/components/features/auth/MfaEnroll";
import { FormAlert } from "@/components/features/auth/FormAlert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { useActionForm } from "@/hooks/useActionForm";
import { adminCopy } from "@/lib/i18n/copy/admin";
import { authCopy, authFields } from "@/lib/i18n/copy/auth";
import { adminLogin } from "@/server/actions/admin.actions";

// Admin login (AC-M1-14, AC-M1-15): password, then TOTP enrol (first time) or challenge.
// Non-staff accounts get FORBIDDEN and no session. All checks run on the server.

export type AdminStep = "password" | "enroll" | "challenge";
const HOME = "/admin";

export function AdminLoginForm({ initialStep }: { initialStep: AdminStep }) {
  const [step, setStep] = useState<AdminStep>(initialStep);
  const f = useActionForm(adminLogin, {
    // Full navigation on purpose: the proxy must see the new session cookies.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    onSuccess: ({ mfa }) => (mfa === "done" ? window.location.assign(HOME) : setStep(mfa)),
  });

  if (step === "enroll") return <MfaEnroll next={HOME} />;
  if (step === "challenge") return <MfaChallenge next={HOME} />;
  return (
    <form action={f.formAction} noValidate className="flex flex-col gap-3">
      <FormAlert message={f.formError} />
      <Input label={authFields.email} name="email" type="email" autoComplete="username" required
        defaultValue={f.lastValue("email")} error={f.fieldError("email")} />
      <PasswordInput label={authFields.password} name="password" autoComplete="current-password" required
        error={f.fieldError("password")} />
      <Button type="submit" loading={f.pending} fullWidth>
        {f.pending ? authCopy.pending : adminCopy.loginSubmit}
      </Button>
    </form>
  );
}
