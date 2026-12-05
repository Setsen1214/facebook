import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { formatDate, t } from "@/lib/i18n/format";
import { newsCopy as m } from "@/lib/i18n/mn/news";
import type { ArticleCard as Card } from "@/types/news";

// One article in a news list (AC-M4-03, AC-M4-05): outlet, author, publish date, title and
// an excerpt. Demo rows carry a visible "Demo" label (AC-M6-16). No counters of any kind.
export function ArticleCard({ article }: { article: Card }) {
  return (
    <article className="flex flex-col gap-1 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <p className="flex flex-wrap items-center gap-2 text-sm text-gray-700">
        <Link href={`/news/o/${article.outletSlug}`} className="font-medium text-gray-900 underline-offset-4 hover:underline">{article.outletName}</Link>
        <span aria-hidden="true">·</span>
        <time dateTime={article.publishedAt}>{formatDate(article.publishedAt)}</time>
        {(article.isDemo || article.outletIsDemo) && <Badge tone="warning">{m.demo}</Badge>}
      </p>
      <h2 className="text-lg font-semibold text-gray-900">
        <Link href={`/news/a/${article.id}`} className="underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500">
          {article.title}
        </Link>
      </h2>
      <p className="text-sm text-gray-700">{t(m.by, { author: article.authorName, outlet: article.outletName })}</p>
      <p className="text-gray-900">{article.excerpt}</p>
    </article>
  );
}
