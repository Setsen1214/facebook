"use client";

import { useState, useTransition } from "react";
import { newsNotesCopy as m } from "@/lib/i18n/mn/news-notes";
import { rateNote } from "@/server/actions/news-notes.actions";

// Helpful / not helpful for one note (AC-M4-06): verified raters only, never the author
// (the server checks both). The chosen value is announced through aria-pressed.
export function NoteRating({ noteId, initial }: { noteId: string; initial: boolean | null }) {
  const [value, setValue] = useState(initial);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const [pending, start] = useTransition();

  function choose(helpful: boolean) {
    start(async () => {
      const res = await rateNote({ noteId, helpful });
      if (res.ok) {
        setValue(helpful);
        setMessage({ text: m.rated, error: false });
      } else setMessage({ text: res.error.fields?.helpful ?? res.error.message, error: true });
    });
  }

  const btn = (on: boolean) =>
    `inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500 disabled:opacity-60 ${on ? "bg-blue-700 text-white" : "bg-white text-gray-900 ring-1 ring-gray-300"}`;
  return (
    <div role="group" aria-label={m.helpfulQuestion} className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-gray-700">{m.helpfulQuestion}</span>
      <button type="button" className={btn(value === true)} aria-pressed={value === true} disabled={pending} onClick={() => choose(true)}>{m.helpful}</button>
      <button type="button" className={btn(value === false)} aria-pressed={value === false} disabled={pending} onClick={() => choose(false)}>{m.notHelpful}</button>
      {message && <span role={message.error ? "alert" : "status"} className={`text-sm ${message.error ? "text-red-700" : "text-green-800"}`}>{message.text}</span>}
    </div>
  );
}
