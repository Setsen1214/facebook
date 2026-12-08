"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { SelectField } from "@/components/features/market/SelectField";
import { useActionForm } from "@/hooks/useActionForm";
import { newsFormsCopy as m } from "@/lib/i18n/copy/news-forms";
import { editArticle, publishArticle } from "@/server/actions/news.actions";
import type { ArticleDetail, Outlet } from "@/types/news";
import { newSource, SourcesFields, type SourceDraft } from "./SourcesFields";

// Publish (AC-M4-02, AC-M4-03) or edit after publish (AC-M4-04). Publish: outlet, title,
// body, author name and 1-10 sources. Edit: title and body with a required correction
// summary that every reader sees in the corrections history; sources and date stay.
type Props = { mode: "publish"; outlets: Outlet[]; authorName: string } | { mode: "edit"; article: ArticleDetail };

export function ArticleForm(props: Props) {
  const router = useRouter();
  const [sources, setSources] = useState<SourceDraft[]>(() => [newSource()]);
  const editing = props.mode === "edit" ? props.article : null;
  const form = useActionForm<{ id: string }>(editing ? editArticle : publishArticle, {
    toInput: (fd) => editing
      ? { ...Object.fromEntries(fd), id: editing.id }
      : { ...Object.fromEntries(fd), sources: sources.map(({ label, url }) => ({ label, url })) },
    onSuccess: (saved) => {
      router.push(`/news/a/${saved.id}`);
      router.refresh();
    },
  });
  const value = (name: string, fallback = "") => form.lastValue(name) ?? fallback;
  return (
    <form action={form.formAction} className="flex flex-col gap-4" noValidate>
      {props.mode === "publish" && (
        <SelectField label={m.outlet} name="outletId" defaultValue={value("outletId", props.outlets[0]?.id)} required
          options={props.outlets.map((o) => ({ value: o.id, label: o.name }))} error={form.fieldError("outletId")} />
      )}
      <Input label={m.articleTitle} name="title" maxLength={200} defaultValue={value("title", editing?.title)} error={form.fieldError("title")} required />
      <Textarea label={m.body} name="body" rows={12} maxLength={20000} defaultValue={value("body", editing?.body)} error={form.fieldError("body")} required />
      {props.mode === "publish" ? (
        <>
          <Input label={m.authorName} name="authorName" maxLength={80} defaultValue={value("authorName", props.authorName)} error={form.fieldError("authorName")} required />
          <SourcesFields sources={sources} onChange={setSources} errorOf={form.fieldError} />
        </>
      ) : (
        <div className="flex flex-col gap-1">
          <p className="text-sm text-fg-muted">{m.correctionHint}</p>
          <Textarea label={m.correctionSummary} name="correctionSummary" rows={3} maxLength={500}
            defaultValue={value("correctionSummary")} error={form.fieldError("correctionSummary")} required />
        </div>
      )}
      {form.formError && <p role="alert" className="text-sm text-danger">{form.formError}</p>}
      <Button type="submit" loading={form.pending}>{editing ? m.saveEdit : m.publish}</Button>
    </form>
  );
}
