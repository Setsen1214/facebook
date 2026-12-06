"use client";

import { FormAlert } from "@/components/features/auth/FormAlert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { useActionForm } from "@/hooks/useActionForm";
import { teenSocialCopy as m } from "@/lib/i18n/mn/teen-social";
import { createTeenGroup } from "@/server/actions/teen-social.actions";

// New teen group (AC-M5-12): always pending until staff approve.
export function GroupForm() {
  const f = useActionForm(createTeenGroup);
  if (f.result?.ok) return <FormAlert message={m.groupCreated} tone="success" />;
  return (
    <form action={f.formAction} className="flex flex-col gap-3" aria-label={m.newGroup}>
      <Input label={m.groupName} name="name" required minLength={3} maxLength={60} defaultValue={f.lastValue("name")} error={f.fieldError("name")} />
      <label className="flex flex-col gap-1 text-sm font-medium text-gray-900">
        {m.groupKind}
        <select name="kind" defaultValue={f.lastValue("kind") ?? "hobby"} className="min-h-11 rounded-lg border border-gray-400 bg-white px-3">
          <option value="hobby">{m.groupKinds.hobby}</option>
          <option value="homework">{m.groupKinds.homework}</option>
        </select>
      </label>
      <Textarea label={m.groupDescription} name="description" maxLength={500} rows={3} defaultValue={f.lastValue("description")} error={f.fieldError("description")} />
      <FormAlert message={f.fieldError("form") ?? f.formError} />
      <Button type="submit" loading={f.pending} className="self-start bg-teal-800 hover:bg-teal-900">{m.groupSubmit}</Button>
    </form>
  );
}
