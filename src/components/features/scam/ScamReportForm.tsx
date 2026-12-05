"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { ImagePicker } from "@/components/features/feed/ImagePicker";
import { SelectField } from "@/components/features/market/SelectField";
import { useActionForm } from "@/hooks/useActionForm";
import { useImageUploads } from "@/hooks/useImageUploads";
import { scamCopy as m } from "@/lib/i18n/mn/scam";
import { submitScamReport } from "@/server/actions/scam.actions";
import type { ScamType } from "@/types/scam";

// Scam report (AC-M3-09, AC-M3-10): who (username, phone or profile link), type,
// description and 1-5 evidence images, plus consent. The report id is made here so the
// evidence can be uploaded into its private folder before the report exists.
const KINDS = Object.keys(m.subjectKinds) as (keyof typeof m.subjectKinds)[];
const TYPES = Object.keys(m.types) as ScamType[];

export function ScamReportForm() {
  const [reportId] = useState(() => crypto.randomUUID());
  const evidence = useImageUploads("scam_evidence", 5, reportId);
  const form = useActionForm(submitScamReport, {
    toInput: (fd) => ({ ...Object.fromEntries(fd), reportId, evidencePaths: evidence.paths }),
  });
  if (form.result?.ok) return <p role="status" className="font-medium text-green-800">{m.submitted}</p>;
  const kind = form.lastValue("subjectKind") ?? "username";
  return (
    <form action={form.formAction} className="flex flex-col gap-4" noValidate>
      <fieldset className="flex flex-col gap-1">
        <legend className="text-sm font-medium text-gray-900">{m.fields.subjectKind}</legend>
        {KINDS.map((k) => (
          <label key={k} className="flex min-h-11 items-center gap-2 text-gray-900">
            <input type="radio" name="subjectKind" value={k} defaultChecked={k === kind} className="size-5" />
            {m.subjectKinds[k]}
          </label>
        ))}
      </fieldset>
      <Input label={m.fields.subject} name="subject" defaultValue={form.lastValue("subject") ?? ""} maxLength={200} autoComplete="off" error={form.fieldError("subject")} required />
      <SelectField label={m.fields.scamType} name="scamType" defaultValue={form.lastValue("scamType")} placeholder="—" required
        options={TYPES.map((t) => ({ value: t, label: m.types[t] }))} error={form.fieldError("scamType")} />
      <Textarea label={m.fields.description} name="description" defaultValue={form.lastValue("description") ?? ""} maxLength={2000} error={form.fieldError("description")} required />
      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium text-gray-900">{m.fields.evidence}</legend>
        <ImagePicker images={evidence.images} max={5} onAdd={evidence.add} onRemove={evidence.remove} />
        {form.fieldError("evidencePaths") && <span role="alert" className="text-sm text-red-700">{form.fieldError("evidencePaths")}</span>}
      </fieldset>
      <label className="flex items-start gap-3 text-sm text-gray-900">
        <input type="checkbox" name="consent" className="mt-1 size-5 shrink-0" />
        <span>{m.fields.consent}</span>
      </label>
      {form.fieldError("consent") && <span role="alert" className="text-sm text-red-700">{form.fieldError("consent")}</span>}
      {form.formError && <p role="alert" className="text-sm text-red-700">{form.formError}</p>}
      <Button type="submit" loading={form.pending} disabled={evidence.busy}>{m.submit}</Button>
    </form>
  );
}
