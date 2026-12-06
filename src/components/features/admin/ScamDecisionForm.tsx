"use client";

import { useRouter } from "next/navigation";
import { FormAlert } from "@/components/features/auth/FormAlert";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { useActionForm, type ActionFn } from "@/hooks/useActionForm";
import { adminScamCopy as m } from "@/lib/i18n/mn/admin-scam";

// Staff decision on a scam report (uphold/dismiss) or on a response (accept/reject),
// always with a reason (AC-M3-14). The DB writes the audit row and the notifications.
// `onDone` lets a cursor list drop the decided item; otherwise the page refreshes.
type Props<T> = { id: string; action: ActionFn<T>; options: readonly ("uphold" | "dismiss" | "accept" | "reject")[]; onDone?: () => void };

export function ScamDecisionForm<T>({ id, action, options, onDone }: Props<T>) {
  const router = useRouter();
  const f = useActionForm(action, { onSuccess: () => (onDone ? onDone() : router.refresh()) });
  return (
    <form action={f.formAction} noValidate className="flex flex-col gap-3">
      <input type="hidden" name="id" value={id} />
      <FormAlert message={f.formError} />
      <fieldset className="flex flex-wrap gap-4">
        <legend className="mb-1 text-sm font-medium text-gray-900">{m.decision}</legend>
        {options.map((d, i) => (
          <label key={d} className="flex min-h-11 items-center gap-2 text-gray-900">
            <input type="radio" name="decision" value={d} defaultChecked={i === 0} className="size-5 accent-blue-700" />
            {m[d]}
          </label>
        ))}
      </fieldset>
      <Textarea label={m.reason} name="reason" required maxLength={500} rows={2} error={f.fieldError("reason")} />
      <Button type="submit" loading={f.pending}>{m.submit}</Button>
    </form>
  );
}
