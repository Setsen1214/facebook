"use client";

import { useRouter } from "next/navigation";
import { FormAlert } from "@/components/features/auth/FormAlert";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { useActionForm } from "@/hooks/useActionForm";
import { adminOutletsCopy as m } from "@/lib/i18n/mn/admin-outlets";
import { decideOutlet } from "@/server/actions/news-outlets.actions";

// Staff decision on an outlet (AC-M4-02, AC-M4-11): approve or reject a pending
// application, or suspend an approved outlet. Reject and suspend need a reason. The DB
// writes the audit row and notifies the applicant. `onDone` lets a cursor list drop the
// decided outlet; otherwise the page refreshes.
type Props = { id: string; options: readonly ("approve" | "reject" | "suspend")[]; onDone?: () => void };

export function OutletDecisionForm({ id, options, onDone }: Props) {
  const router = useRouter();
  const f = useActionForm(decideOutlet, { onSuccess: () => (onDone ? onDone() : router.refresh()) });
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
      <Textarea label={m.reason} name="reason" maxLength={500} rows={2} error={f.fieldError("reason")} />
      <Button type="submit" loading={f.pending}>{m.submit}</Button>
    </form>
  );
}
