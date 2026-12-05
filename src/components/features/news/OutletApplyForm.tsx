"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { ImagePicker } from "@/components/features/feed/ImagePicker";
import { useActionForm } from "@/hooks/useActionForm";
import { useImageUploads } from "@/hooks/useImageUploads";
import { newsFormsCopy as m } from "@/lib/i18n/mn/news-forms";
import { applyOutlet } from "@/server/actions/news-outlets.actions";

// Outlet application (AC-M4-01): name, description, the registration certificate image and
// consent. The outlet id is made here so the certificate is uploaded into its private
// outlet-docs folder first; only staff can open it, and it is deleted at the decision.
export function OutletApplyForm() {
  const [outletId] = useState(() => crypto.randomUUID());
  const cert = useImageUploads("outlet_cert", 1, outletId);
  const form = useActionForm(applyOutlet, {
    toInput: (fd) => ({ ...Object.fromEntries(fd), id: outletId, certPath: cert.paths[0] ?? "" }),
  });
  if (form.result?.ok) return <p role="status" className="font-medium text-green-800">{m.applied}</p>;
  return (
    <form action={form.formAction} className="flex flex-col gap-4" noValidate>
      <Input label={m.name} name="name" maxLength={80} defaultValue={form.lastValue("name") ?? ""} error={form.fieldError("name")} required />
      <Textarea label={m.description} name="description" maxLength={1000} rows={4} defaultValue={form.lastValue("description") ?? ""} error={form.fieldError("description")} required />
      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium text-gray-900">{m.cert}</legend>
        <ImagePicker images={cert.images} max={1} onAdd={cert.add} onRemove={cert.remove} />
        {form.fieldError("certPath") && <span role="alert" className="text-sm text-red-700">{form.fieldError("certPath")}</span>}
      </fieldset>
      <label className="flex items-start gap-3 text-sm text-gray-900">
        <input type="checkbox" name="consent" className="mt-1 size-5 shrink-0" />
        <span>{m.consent}</span>
      </label>
      {form.fieldError("consent") && <span role="alert" className="text-sm text-red-700">{form.fieldError("consent")}</span>}
      {form.formError && <p role="alert" className="text-sm text-red-700">{form.formError}</p>}
      <Button type="submit" loading={form.pending} disabled={cert.busy}>{m.applySubmit}</Button>
    </form>
  );
}
