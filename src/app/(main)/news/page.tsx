import type { Metadata } from "next";
import Link from "next/link";
import { NewsList } from "@/components/features/news/NewsList";
import { newsCopy as m } from "@/lib/i18n/mn/news";

// /news (spec features M4, AC-M4-05): articles of the outlets the user follows, newest
// first by publish date only (no ranking, no boost). "All outlets" is the same order.
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export const metadata: Metadata = { title: m.title, robots: { index: false } };

const link = "inline-flex min-h-11 items-center font-medium text-blue-800 underline";
const tab = "inline-flex min-h-11 items-center rounded-lg px-3 font-medium focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500";

export default async function NewsPage({ searchParams }: Props) {
  const scope = (await searchParams).scope === "all" ? "all" : "followed";
  return (
    <main id="main" tabIndex={-1} className="mx-auto flex w-full max-w-xl flex-col gap-4 px-3 focus:outline-none sm:px-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold text-gray-900">{m.title}</h1>
        <div className="flex flex-wrap gap-3">
          <Link href="/news/outlets" className={link}>{m.outlets}</Link>
          <Link href="/news/write" className={link}>{m.write}</Link>
          <Link href="/news/apply" className={link}>{m.apply}</Link>
        </div>
      </div>
      <nav aria-label={m.scopeLabel} className="flex gap-2">
        {(["followed", "all"] as const).map((s) => (
          <Link key={s} href={s === "all" ? "/news?scope=all" : "/news"} aria-current={scope === s ? "page" : undefined}
            className={`${tab} ${scope === s ? "bg-blue-700 text-white" : "bg-white text-gray-900 ring-1 ring-gray-300"}`}>
            {m.scopes[s]}
          </Link>
        ))}
      </nav>
      <NewsList key={scope} scope={scope} />
    </main>
  );
}
