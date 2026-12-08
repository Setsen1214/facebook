import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { ArticleForm } from "@/components/features/news/ArticleForm";
import { newsFormsCopy as m } from "@/lib/i18n/copy/news-forms";
import { getArticle } from "@/server/services/articles-query.service";

// /news/a/[id]/edit (spec features M4 editArticle, AC-M4-04): writers of the article's
// outlet edit title and body with a required correction summary. Others are sent back
// to the article; edit_article() refuses them too.
type Props = { params: Promise<{ id: string }> };

export function generateMetadata(): Metadata {
  return { title: m.editTitle, robots: { index: false } };
}

export default async function EditArticlePage({ params }: Props) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const res = await getArticle(id);
  if (!res.ok) {
    if (res.error.code === "NOT_FOUND") notFound();
    throw new Error(res.error.message);
  }
  if (!res.data.canEdit) redirect(`/news/a/${id}`);
  return (
    <main id="main" tabIndex={-1} className="px-4 py-4 focus:outline-none">
      <h1 className="mb-3 text-xl font-bold tracking-tight text-fg">{m.editTitle}</h1>
      <Card>
        <ArticleForm mode="edit" article={res.data} />
      </Card>
    </main>
  );
}
