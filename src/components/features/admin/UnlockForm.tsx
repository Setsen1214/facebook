"use client";

import { useRouter } from "next/navigation";
import { FormAlert } from "@/components/features/auth/FormAlert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useActionForm } from "@/hooks/useActionForm";
import { reviewCopy as t } from "@/lib/i18n/copy/verification-admin";
import { unlockVerification } from "@/server/actions/verification.actions";

// Admin unlock of a user locked after three rejections, with an audited reason (AC-M1-36).
export function UnlockForm({ userId, name }: { userId: string; name: string }) {
  const router = useRouter();
  const f = useActionForm(unlockVerification, { onSuccess: () => router.refresh() });
  return (
    <form action={f.formAction} noValidate aria-label={`${t.unlockTitle}: ${name}`} className="flex flex-col gap-2 sm:flex-row sm:items-end">
      <input type="hidden" name="userId" value={userId} />
      <FormAlert message={f.formError} />
      <Input label={t.unlockReason} name="reason" required maxLength={300} error={f.fieldError("reason")} />
      <Button type="submit" variant="secondary" loading={f.pending}>{t.unlockSubmit}</Button>
    </form>
  );
}
