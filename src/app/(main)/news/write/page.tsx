import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { ArticleForm } from "@/components/features/news/ArticleForm";
import { newsCopy } from "@/lib/i18n/copy/news";
import { newsFormsCopy as m } from "@/lib/i18n/copy/news-forms";
import { getMe } from "@/server/services/me.service";
import { myWritableOutlets } from "@/server/services/outlets.service";

// /news/write (spec features M4 publishArticle, AC-M4-02, AC-M4-03): only members of an
// approved outlet (and verified) see the form; everyone else is told why.
export function generateMetadata(): Metadata {
  return { title: m.writeTitle, robots: { index: false } };
}

export default async function WriteArticlePage() {
  const [me, mine] = await Promise.all([getMe(), myWritableOutlets()]);
  const outlets = mine.ok && me.ok && me.data.canCreate ? mine.data.outlets : [];
  return (
    <main id="main" tabIndex={-1} className="px-4 py-4 focus:outline-none">
      <h1 className="mb-3 text-xl font-bold tracking-tight text-fg">{m.writeTitle}</h1>
      <Card>
        {outlets.length > 0 && me.ok ? (
          <ArticleForm mode="publish" outlets={outlets} authorName={me.data.displayName} />
        ) : (
          <div className="flex flex-col gap-2">
            <p className="text-fg">{m.noOutlet}</p>
            <Link href="/news/apply" className="w-fit inline-flex min-h-11 items-center rounded-full bg-primary-soft px-4 text-sm font-semibold text-primary-soft-fg transition-[background-color] duration-150 ease-out hover:bg-primary-soft/70 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40">{newsCopy.apply}</Link>
          </div>
        )}
      </Card>
    </main>
  );
}
