"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormAlert } from "@/components/features/auth/FormAlert";
import { Button } from "@/components/ui/Button";
import { useIdUpload, type UploadState } from "@/hooks/useIdUpload";
import { verificationCopy as t } from "@/lib/i18n/mn/verification";
import { submitVerification } from "@/server/actions/verification.actions";

// Upload front and selfie, then submit (AC-M1-30..32). Each file uploads on choose and
// shows its own progress and error; submit is enabled once both are stored.

function FileField({ id, label, state, onChoose }: { id: string; label: string; state: UploadState; onChoose: (f?: File) => void }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium text-gray-900">{label}</label>
      <input id={id} type="file" accept="image/jpeg,image/png,image/webp" capture="environment"
        aria-describedby={`${id}-status`} aria-invalid={state.error ? true : undefined}
        disabled={state.status === "uploading"} onChange={(e) => onChoose(e.target.files?.[0])}
        className="min-h-11 rounded-lg border border-gray-500 bg-white p-2 text-sm text-gray-900" />
      <p id={`${id}-status`} aria-live="polite" className={state.error ? "text-sm text-red-700" : "text-sm text-gray-700"}>
        {state.error ?? (state.status === "uploading" ? t.uploading : state.status === "done" ? t.uploaded : "")}
      </p>
    </div>
  );
}

export function IdUploadStep() {
  const router = useRouter();
  const front = useIdUpload("front");
  const selfie = useIdUpload("selfie");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!front.path || !selfie.path) return setError(t.bothRequired);
    setPending(true);
    const res = await submitVerification({ consent: true, frontPath: front.path, selfiePath: selfie.path });
    setPending(false);
    if (res.ok) return router.refresh();
    setError(res.error.message);
  }

  return (
    <div className="flex flex-col gap-4">
      <FormAlert message={error} />
      <FileField id="id-front" label={t.frontLabel} state={front} onChoose={front.choose} />
      <FileField id="id-selfie" label={t.selfieLabel} state={selfie} onChoose={selfie.choose} />
      <Button onClick={submit} loading={pending} disabled={!front.path || !selfie.path}>{t.submit}</Button>
    </div>
  );
}
