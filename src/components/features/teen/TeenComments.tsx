"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { teenCopy as m } from "@/lib/i18n/mn/teen";
import { createTeenComment, listTeenComments } from "@/server/actions/teen-content.actions";
import type { TeenComment } from "@/types/teen";

// Comments of one teen post (AC-M5-12): opened on demand, newest at the bottom, a short form.
export function TeenComments({ postId }: { postId: string }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<TeenComment[]>([]);
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const res = await listTeenComments({ postId });
    if (res.ok) setItems(res.data);
  }
  async function toggle() {
    if (!open) await load();
    setOpen(!open);
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const res = await createTeenComment({ postId, body });
    if (!res.ok) return setError(res.error.fields?.form ?? res.error.fields?.body ?? res.error.message);
    setError(null);
    setBody("");
    await load();
  }

  return (
    <div className="w-full">
      <Button type="button" size="sm" variant="ghost" aria-expanded={open} onClick={() => void toggle()}>{m.comments}</Button>
      {open && (
        <div className="mt-2 flex flex-col gap-2">
          <ul className="flex flex-col gap-1">
            {items.map((c) => (
              <li key={c.id} className="rounded-lg bg-teal-50 p-2 text-sm text-gray-900">
                <span className="font-semibold">{c.authorName}</span> {c.body}
              </li>
            ))}
          </ul>
          <form onSubmit={submit} className="flex gap-2">
            <label className="sr-only" htmlFor={`c-${postId}`}>{m.commentLabel}</label>
            <input id={`c-${postId}`} value={body} onChange={(e) => setBody(e.target.value)} maxLength={1000} required
              className="min-h-11 flex-1 rounded-lg border border-gray-400 px-3" placeholder={m.commentLabel} />
            <Button type="submit" size="sm">{m.commentSubmit}</Button>
          </form>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        </div>
      )}
    </div>
  );
}
