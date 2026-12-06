"use client";

import { useRouter } from "next/navigation";
import { FormAlert } from "@/components/features/auth/FormAlert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useActionForm } from "@/hooks/useActionForm";
import { teenLinkCopy as m } from "@/lib/i18n/mn/teen";
import { inviteParent } from "@/server/actions/teen.actions";

// Parent invite (AC-M5-05): the email is sent once and never stored.
export function InviteParentForm() {
  const router = useRouter();
  const f = useActionForm(inviteParent, { onSuccess: () => router.refresh() });
  const error = f.fieldError("form") ?? f.formError;
  return (
    <form action={f.formAction} className="flex flex-col gap-3" aria-label={m.title}>
      <p className="text-gray-800">{m.intro}</p>
      <Input label={m.email} name="parentEmail" type="email" autoComplete="off" required defaultValue={f.lastValue("parentEmail")} error={f.fieldError("parentEmail")} />
      <FormAlert message={error} />
      <FormAlert message={f.result?.ok ? m.sent : null} tone="success" />
      <Button type="submit" loading={f.pending} className="self-start bg-teal-800 hover:bg-teal-900">{m.submit}</Button>
    </form>
  );
}
