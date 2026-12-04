"use client";

import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { useActionForm } from "@/hooks/useActionForm";
import { authCopy, authFields } from "@/lib/i18n/mn/auth";
import { resetPassword } from "@/server/actions/auth-password.actions";
import { FormAlert } from "./FormAlert";

// New password from the recovery link (AC-M1-11). The service signs out every session after.
export function ResetPasswordForm() {
  const f = useActionForm(resetPassword);
  if (f.result?.ok) {
    return (
      <div className="flex flex-col gap-3">
        <FormAlert tone="success" message={authCopy.resetDone} />
        <Link href="/login" className="text-blue-800 underline">{authCopy.backToLogin}</Link>
      </div>
    );
  }
  return (
    <form action={f.formAction} noValidate className="flex flex-col gap-3">
      <FormAlert message={f.formError} />
      <PasswordInput label={authFields.newPassword} name="password" autoComplete="new-password" required showStrength
        error={f.fieldError("password")} />
      <PasswordInput label={authFields.confirmPassword} name="confirmPassword" autoComplete="new-password" required
        error={f.fieldError("confirmPassword")} />
      <Button type="submit" loading={f.pending} fullWidth>
        {f.pending ? authCopy.pending : authCopy.resetSubmit}
      </Button>
    </form>
  );
}
