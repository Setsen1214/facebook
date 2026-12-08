"use client";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { useActionForm } from "@/hooks/useActionForm";
import { authCopy, authFields } from "@/lib/i18n/copy/auth";
import { settingsCopy } from "@/lib/i18n/copy/settings";
import { changeEmail } from "@/server/actions/auth-password.actions";
import { FormAlert } from "./FormAlert";

// Change email: confirmation goes to the new address; the old one stays active (AC-M1-12).
export function EmailChangeForm() {
  const f = useActionForm(changeEmail);
  return (
    <form action={f.formAction} noValidate className="flex flex-col gap-3">
      <FormAlert message={f.formError} />
      <FormAlert tone="success" message={f.result?.ok ? authCopy.emailChangePending : null} />
      <Input label={authFields.newEmail} name="newEmail" type="email" autoComplete="email" required
        hint={settingsCopy.emailHint} defaultValue={f.lastValue("newEmail")} error={f.fieldError("newEmail")} />
      <PasswordInput label={authFields.currentPassword} name="password" autoComplete="current-password" required
        error={f.fieldError("password")} />
      <Button type="submit" loading={f.pending}>{settingsCopy.emailSubmit}</Button>
    </form>
  );
}
