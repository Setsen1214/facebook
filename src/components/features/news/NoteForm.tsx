"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { useActionForm } from "@/hooks/useActionForm";
import { newsNotesCopy as m } from "@/lib/i18n/copy/news-notes";
import { addContextNote } from "@/server/actions/news-notes.actions";

// Add a context note (AC-M4-06): verified users, one per article, 20-800 characters. The
// note stays unlisted for readers until raters from both clusters find it helpful.
export function NoteForm({ articleId }: { articleId: string }) {
  const router = useRouter();
  const form = useActionForm(addContextNote, { onSuccess: () => router.refresh() });
  return (
    <form action={form.formAction} noValidate className="flex flex-col gap-3">
      <input type="hidden" name="articleId" value={articleId} />
      <Textarea label={m.body} name="body" rows={3} maxLength={800} defaultValue={form.lastValue("body") ?? ""} error={form.fieldError("body")} required />
      {form.formError && <p role="alert" className="text-sm text-danger">{form.formError}</p>}
      <Button type="submit" loading={form.pending} className="w-fit">{m.submit}</Button>
    </form>
  );
}
