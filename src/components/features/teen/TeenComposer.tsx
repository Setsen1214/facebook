"use client";

import { useState } from "react";
import { FormAlert } from "@/components/features/auth/FormAlert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Textarea } from "@/components/ui/Textarea";
import { useTeenImages } from "@/hooks/useTeenImages";
import { teenCopy as m } from "@/lib/i18n/mn/teen";
import { createTeenPost } from "@/server/actions/teen-content.actions";

// Teen composer (AC-M5-12): text with a kind, up to 4 WebP images. Image posts go to staff
// review first, so the author is told "pending review".
const KINDS = ["lifestyle", "hobby", "homework"] as const;

export function TeenComposer({ groupId, onPosted }: { groupId?: string; onPosted?: () => void }) {
  const [body, setBody] = useState("");
  const [kind, setKind] = useState<(typeof KINDS)[number]>("lifestyle");
  const [msg, setMsg] = useState<{ text: string; tone: "error" | "success" } | null>(null);
  const [pending, setPending] = useState(false);
  const img = useTeenImages(4);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    const res = await createTeenPost({ body, kind, groupId, imagePaths: img.paths });
    setPending(false);
    if (!res.ok) return setMsg({ text: res.error.fields?.form ?? res.error.fields?.body ?? res.error.message, tone: "error" });
    setMsg({ text: res.data.status === "pending" ? m.postedPending : m.posted, tone: "success" });
    setBody("");
    img.clear();
    onPosted?.();
  }

  return (
    <Card>
      <form onSubmit={submit} className="flex flex-col gap-3" aria-label={m.composerTitle}>
        <Textarea label={m.composerBody} value={body} onChange={(e) => setBody(e.target.value)} maxLength={2000} required rows={3} />
        <label className="flex flex-col gap-1 text-sm font-medium text-gray-900">
          {m.composerKind}
          <select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} className="min-h-11 rounded-lg border border-gray-400 bg-white px-3">
            {KINDS.map((k) => <option key={k} value={k}>{m.kinds[k]}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-gray-900">
          {m.composerImages}
          <input type="file" accept="image/*" multiple disabled={img.images.length >= 4} onChange={(e) => { img.add(e.target.files, m.uploading); e.target.value = ""; }} className="min-h-11" />
          <span className="font-normal text-gray-700">{m.composerImageNote}</span>
        </label>
        {img.images.length > 0 && (
          <ul className="flex flex-col gap-1 text-sm">
            {img.images.map((i) => (
              <li key={i.id} className="flex items-center justify-between gap-2">
                <span className={i.status === "error" ? "text-red-700" : "text-gray-800"}>{i.status === "uploading" ? m.uploading : i.error ?? i.name}</span>
                <Button type="button" size="sm" variant="ghost" onClick={() => img.remove(i.id)}>{m.removeImage}</Button>
              </li>
            ))}
          </ul>
        )}
        <FormAlert message={msg?.text} tone={msg?.tone} />
        <Button type="submit" loading={pending} disabled={img.busy || body.trim() === ""} className="self-end bg-teal-800 hover:bg-teal-900">{m.composerSubmit}</Button>
      </form>
    </Card>
  );
}
