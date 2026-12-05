"use client";

import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { useActionForm } from "@/hooks/useActionForm";
import { scamCopy as m } from "@/lib/i18n/mn/scam";
import { respondToScamReport } from "@/server/actions/scam.actions";

// The accused's response or appeal on an upheld report (AC-M3-13). Staff accept or reject
// it; until then it is shown next to the public entry. One open response at a time.
const KINDS = ["response", "appeal"] as const;

export function RespondForm({ reportId }: { reportId: string }) {
  const form = useActionForm(respondToScamReport);
  if (form.result?.ok) return <p role="status" className="font-medium text-green-800">{m.respondDone}</p>;
  const kind = form.lastValue("kind") ?? "response";
  return (
    <form action={form.formAction} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="reportId" value={reportId} />
      <fieldset className="flex flex-col gap-1">
        <legend className="text-sm font-medium text-gray-900">{m.fields.scamType}</legend>
        {KINDS.map((k) => (
          <label key={k} className="flex min-h-11 items-center gap-2 text-gray-900">
            <input type="radio" name="kind" value={k} defaultChecked={k === kind} className="size-5" />
            {m.respondKinds[k]}
          </label>
        ))}
      </fieldset>
      <Textarea label={m.respondBody} name="body" defaultValue={form.lastValue("body") ?? ""} maxLength={2000} error={form.fieldError("body")} required />
      {form.formError && <p role="alert" className="text-sm text-red-700">{form.formError}</p>}
      <Button type="submit" loading={form.pending}>{m.respondSubmit}</Button>
    </form>
  );
}
