"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { dmCopy as m } from "@/lib/i18n/mn/dm";

// Chat composer (AC-M2-23, AC-M2-25): text and one optional image. When sending is not
// allowed (block, unverified, age rule) every control is disabled and the reason shown.
export function MessageComposer({ disabledReason, onSend }: { disabledReason: string | null; onSend: (body: string, file: File | null) => void }) {
  const id = useId();
  const [body, setBody] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const disabled = disabledReason !== null;

  function submit() {
    if (disabled || (!body.trim() && !file)) return;
    onSend(body, file);
    setBody("");
    setFile(null);
  }

  return (
    <form aria-label={m.composerPlaceholder} className="sticky bottom-16 flex flex-col gap-2 border-t border-gray-200 bg-white p-3 md:bottom-0"
      onSubmit={(e) => { e.preventDefault(); submit(); }}>
      {disabled && <p id={`${id}-reason`} role="status" className="text-sm text-gray-800">{disabledReason}</p>}
      {file && (
        <p className="flex items-center gap-2 text-sm text-gray-800">
          {file.name}
          <button type="button" onClick={() => setFile(null)} className="min-h-11 px-2 underline">{m.removeImage}</button>
        </p>
      )}
      <div className="flex items-end gap-2">
        <label className={`inline-flex size-11 shrink-0 items-center justify-center rounded-full ${disabled ? "opacity-50" : "cursor-pointer hover:bg-gray-100"} focus-within:ring-4 focus-within:ring-blue-500`}>
          <span aria-hidden="true">🖼</span>
          <span className="sr-only">{m.attachImage}</span>
          <input type="file" accept="image/jpeg,image/png,image/webp" disabled={disabled} className="sr-only"
            aria-describedby={disabled ? `${id}-reason` : undefined} onChange={(e) => { setFile(e.target.files?.[0] ?? null); e.target.value = ""; }} />
        </label>
        <label htmlFor={`${id}-body`} className="sr-only">{m.composerPlaceholder}</label>
        <textarea id={`${id}-body`} rows={1} value={body} maxLength={2000} disabled={disabled} placeholder={m.composerPlaceholder}
          aria-describedby={disabled ? `${id}-reason` : undefined} onChange={(e) => setBody(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }}
          className="min-h-11 flex-1 resize-none rounded-2xl border border-gray-500 px-3 py-2 text-base disabled:bg-gray-100" />
        <Button type="submit" disabled={disabled || (!body.trim() && !file)}>{m.send}</Button>
      </div>
    </form>
  );
}
