import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { ArticleForm } from "@/components/features/news/ArticleForm";
import { newsCopy } from "@/lib/i18n/mn/news";
import { newsFormsCopy as m } from "@/lib/i18n/mn/news-forms";
import { getMe } from "@/server/services/me.service";
import { myWritableOutlets } from "@/server/services/outlets.service";

// /news/write (spec features M4 publishArticle, AC-M4-02, AC-M4-03): only members of an
// approved outlet (and verified) see the form; everyone else is told why.
export const metadata: Metadata = { title: m.writeTitle, robots: { index: false } };

export default async function WriteArticlePage() {
  const [me, mine] = await Promise.all([getMe(), myWritableOutlets()]);
  const outlets = mine.ok && me.ok && me.data.canCreate ? mine.data.outlets : [];
  return (
    <main id="main" tabIndex={-1} className="mx-auto w-full max-w-xl px-3 focus:outline-none sm:px-0">
      <h1 className="mb-3 text-xl font-bold text-gray-900">{m.writeTitle}</h1>
      <Card>
        {outlets.length > 0 && me.ok ? (
          <ArticleForm mode="publish" outlets={outlets} authorName={me.data.displayName} />
        ) : (
          <div className="flex flex-col gap-2">
            <p className="text-gray-900">{m.noOutlet}</p>
            <Link href="/news/apply" className="inline-flex min-h-11 w-fit items-center font-medium text-blue-800 underline">{newsCopy.apply}</Link>
          </div>
        )}
      </Card>
    </main>
  );
}
