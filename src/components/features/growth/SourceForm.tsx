"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormAlert } from "@/components/features/auth/FormAlert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useActionForm } from "@/hooks/useActionForm";
import { authCopy } from "@/lib/i18n/mn/auth";
import { sourcesCopy } from "@/lib/i18n/mn/growth";
import { createSource } from "@/server/actions/growth.actions";

// Create a source (admin, AC-M1-27). The server checks the role and the slug pattern.
export function SourceForm() {
  const router = useRouter();
  const [created, setCreated] = useState(false);
  const f = useActionForm(createSource, {
    onSuccess: () => {
      setCreated(true);
      router.refresh();
    },
  });
  return (
    <form action={f.formAction} noValidate className="flex flex-col gap-3" onChange={() => setCreated(false)}>
      <FormAlert message={f.formError} />
      <FormAlert tone="success" message={created ? sourcesCopy.created : null} />
      <Input label={sourcesCopy.labelLabel} name="label" required maxLength={80}
        defaultValue={f.lastValue("label")} error={f.fieldError("label")} />
      <Input label={sourcesCopy.slugLabel} name="slug" required maxLength={40} hint={sourcesCopy.slugHint}
        autoCapitalize="none" autoCorrect="off" spellCheck={false}
        defaultValue={f.lastValue("slug")} error={f.fieldError("slug")} />
      <div className="flex flex-col gap-1">
        <label htmlFor="source-kind" className="text-sm font-medium text-gray-900">{sourcesCopy.kindLabel}</label>
        <select id="source-kind" name="kind" defaultValue="qr" className="min-h-11 rounded-lg border border-gray-400 bg-white px-3 text-gray-900">
          {(Object.keys(sourcesCopy.kinds) as (keyof typeof sourcesCopy.kinds)[]).map((k) => (
            <option key={k} value={k}>{sourcesCopy.kinds[k]}</option>
          ))}
        </select>
      </div>
      <Button type="submit" loading={f.pending}>{f.pending ? authCopy.pending : sourcesCopy.create}</Button>
    </form>
  );
}
