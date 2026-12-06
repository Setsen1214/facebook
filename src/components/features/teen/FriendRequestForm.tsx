"use client";

import { useRouter } from "next/navigation";
import { FormAlert } from "@/components/features/auth/FormAlert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useActionForm } from "@/hooks/useActionForm";
import { teenSocialCopy as m } from "@/lib/i18n/mn/teen-social";
import { requestFriend } from "@/server/actions/teen-social.actions";

// Friend request by exact handle code only (AC-M5-09): there is no teen search.
export function FriendRequestForm() {
  const router = useRouter();
  const f = useActionForm(requestFriend, { onSuccess: () => router.refresh() });
  return (
    <form action={f.formAction} className="flex flex-col gap-3" aria-label={m.addTitle}>
      <Input label={m.codeLabel} name="handleCode" required minLength={8} maxLength={8} autoComplete="off" autoCapitalize="characters"
        defaultValue={f.lastValue("handleCode")} error={f.fieldError("handleCode")} />
      <FormAlert message={f.fieldError("form") ?? f.formError} />
      <FormAlert message={f.result?.ok ? m.requestSent : null} tone="success" />
      <Button type="submit" loading={f.pending} className="self-start bg-teal-800 hover:bg-teal-900">{m.addSubmit}</Button>
    </form>
  );
}
