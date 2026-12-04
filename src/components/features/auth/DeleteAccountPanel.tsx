"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { useActionForm } from "@/hooks/useActionForm";
import { authFields } from "@/lib/i18n/mn/auth";
import { DELETION_PAGE } from "@/lib/login-redirect";
import { settingsCopy } from "@/lib/i18n/mn/settings";
import { deleteAccount } from "@/server/actions/auth-account.actions";
import { FormAlert } from "./FormAlert";

// Delete account (AC-M1-20): password plus an explicit confirmation tick. On success the
// account is deactivated and the user lands on the deletion page with the anonymization date.
export function DeleteAccountPanel() {
  const router = useRouter();
  const [confirmed, setConfirmed] = useState(false);
  const f = useActionForm(deleteAccount, { onSuccess: () => router.replace(DELETION_PAGE) });
  return (
    <form action={f.formAction} noValidate className="flex flex-col gap-3">
      <p className="text-sm text-gray-900">{settingsCopy.deleteBody}</p>
      <FormAlert message={f.formError} />
      <PasswordInput label={authFields.currentPassword} name="password" autoComplete="current-password" required
        error={f.fieldError("password")} />
      <div className="flex min-h-11 items-center gap-3">
        <input id="delete-confirm" type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)}
          className="size-5 accent-red-700" />
        <label htmlFor="delete-confirm" className="text-sm text-gray-900">{settingsCopy.deleteConfirm}</label>
      </div>
      <Button type="submit" variant="danger" loading={f.pending} disabled={!confirmed}>{settingsCopy.deleteSubmit}</Button>
    </form>
  );
}
