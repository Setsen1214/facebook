"use client";

import { Button } from "@/components/ui/Button";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { useActionForm } from "@/hooks/useActionForm";
import { authFields } from "@/lib/i18n/mn/auth";
import { settingsCopy } from "@/lib/i18n/mn/settings";
import { reauthenticate } from "@/server/actions/auth-account.actions";
import { FormAlert } from "./FormAlert";

export const EXPORT_URL = "/api/me/export";

/** Opens the attachment through a temporary link; the page itself stays. */
function download() {
  const link = document.createElement("a");
  link.href = EXPORT_URL;
  link.download = "";
  link.click();
}

// Export (AC-M1-19): re-auth with the password sets a 10-minute cookie, then the browser
// opens the JSON attachment. Errors from the download (for example 3 per day) come back as JSON.
export function ExportPanel() {
  const f = useActionForm(reauthenticate, { onSuccess: download });
  return (
    <form action={f.formAction} noValidate className="flex flex-col gap-3">
      <p className="text-sm text-gray-900">{settingsCopy.exportBody}</p>
      <FormAlert message={f.formError} />
      <FormAlert tone="success" message={f.result?.ok ? settingsCopy.exportStarted : null} />
      <PasswordInput label={authFields.currentPassword} name="password" autoComplete="current-password" required
        error={f.fieldError("password")} />
      <Button type="submit" variant="secondary" loading={f.pending}>{settingsCopy.exportSubmit}</Button>
    </form>
  );
}
