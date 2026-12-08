"use client";

import { Button } from "@/components/ui/Button";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { useActionForm } from "@/hooks/useActionForm";
import { authCopy, authFields } from "@/lib/i18n/copy/auth";
import { settingsCopy } from "@/lib/i18n/copy/settings";
import { changePassword } from "@/server/actions/auth-password.actions";
import { FormAlert } from "./FormAlert";

// Change password: needs the current password (AC-M1-12).
export function PasswordChangeForm() {
  const f = useActionForm(changePassword);
  return (
    <form action={f.formAction} noValidate className="flex flex-col gap-3">
      <FormAlert message={f.formError} />
      <FormAlert tone="success" message={f.result?.ok ? authCopy.passwordChanged : null} />
      <PasswordInput label={authFields.currentPassword} name="current" autoComplete="current-password" required
        error={f.fieldError("current")} />
      <PasswordInput label={authFields.newPassword} name="next" autoComplete="new-password" required showStrength
        error={f.fieldError("next")} />
      <PasswordInput label={authFields.confirmPassword} name="confirm" autoComplete="new-password" required
        error={f.fieldError("confirm")} />
      <Button type="submit" loading={f.pending}>{settingsCopy.passwordSubmit}</Button>
    </form>
  );
}
