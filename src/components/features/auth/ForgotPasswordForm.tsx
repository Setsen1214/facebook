"use client";

import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useActionForm } from "@/hooks/useActionForm";
import { authCopy, authFields } from "@/lib/i18n/mn/auth";
import { requestPasswordReset } from "@/server/actions/auth-password.actions";
import { FormAlert } from "./FormAlert";

// Forgot password (AC-M1-11). Same answer for known and unknown emails.
export function ForgotPasswordForm() {
  const f = useActionForm(requestPasswordReset);
  const sent = f.result?.ok === true;

  return (
    <form action={f.formAction} noValidate className="flex flex-col gap-3">
      <FormAlert message={f.formError} />
      <FormAlert tone="success" message={sent ? authCopy.forgotSent : null} />
      <Input label={authFields.email} name="email" type="email" autoComplete="email" required
        defaultValue={f.lastValue("email")} error={f.fieldError("email")} />
      <Button type="submit" loading={f.pending} fullWidth>
        {f.pending ? authCopy.pending : authCopy.forgotSubmit}
      </Button>
      <Link href="/login" className="text-center text-blue-800 underline">{authCopy.backToLogin}</Link>
    </form>
  );
}
