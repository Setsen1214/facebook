import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/Badge";
import { ArticleMenu } from "@/components/features/news/ArticleMenu";
import { CorrectionsHistory } from "@/components/features/news/CorrectionsHistory";
import { NotesSection } from "@/components/features/news/NotesSection";
import { SourcesList } from "@/components/features/news/SourcesList";
import { formatDateTime, t } from "@/lib/i18n/format";
import { newsCopy as m } from "@/lib/i18n/mn/news";
import { getArticle } from "@/server/services/articles-query.service";
import { listNotes } from "@/server/services/notes.service";

// /news/a/[id] (spec features M4, AC-M4-03, AC-M4-04, AC-M4-06, AC-M4-07): outlet with the
// verified badge, author, publish date, body, sources, corrections history and context notes.
type Props = { params: Promise<{ id: string }> };

export const metadata: Metadata = { robots: { index: false } };

export default async function ArticlePage({ params }: Props) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [res, notes] = await Promise.all([getArticle(id), listNotes(id)]);
  if (!res.ok) {
    if (res.error.code === "NOT_FOUND") notFound();
    throw new Error(res.error.message);
  }
  const a = res.data;
  return (
    <main id="main" tabIndex={-1} className="mx-auto flex w-full max-w-xl flex-col gap-4 px-3 focus:outline-none sm:px-0">
      <article className="flex flex-col gap-3">
        <header className="flex flex-col gap-1">
          <p className="flex flex-wrap items-center gap-2 text-sm text-gray-700">
            <Link href={`/news/o/${a.outletSlug}`} className="font-semibold text-gray-900 underline-offset-4 hover:underline">{a.outletName}</Link>
            <Badge tone="success">{m.approvedBadge}</Badge>
            {(a.isDemo || a.outletIsDemo) && <Badge tone="warning">{m.demo}</Badge>}
            {a.status === "hidden" && <Badge>{m.hidden}</Badge>}
          </p>
          <div className="flex items-start justify-between gap-2">
            <h1 className="text-2xl font-bold text-gray-900">{a.title}</h1>
            <ArticleMenu articleId={a.id} />
          </div>
          <p className="text-sm text-gray-700">{t(m.by, { author: a.authorName, outlet: a.outletName })}</p>
          <p className="text-sm text-gray-700">
            <time dateTime={a.publishedAt}>{t(m.published, { date: formatDateTime(a.publishedAt) })}</time>
            {a.corrections.length > 0 && <> · <time dateTime={a.updatedAt}>{t(m.updated, { date: formatDateTime(a.updatedAt) })}</time></>}
          </p>
          {a.canEdit && <Link href={`/news/a/${a.id}/edit`} className="inline-flex min-h-11 w-fit items-center font-medium text-blue-800 underline">{m.edit}</Link>}
        </header>
        <div className="whitespace-pre-line text-gray-900">{a.body}</div>
        <SourcesList sources={a.sources} />
      </article>
      <CorrectionsHistory corrections={a.corrections} />
      {notes.ok && <NotesSection articleId={a.id} notes={notes.data} />}
    </main>
  );
}
