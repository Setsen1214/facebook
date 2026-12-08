import type { Metadata } from "next";
import Link from "next/link";
import { NewsList } from "@/components/features/news/NewsList";
import { newsCopy as m } from "@/lib/i18n/copy/news";

// /news (spec features M4, AC-M4-05): articles of the outlets the user follows, newest
// first by publish date only (no ranking, no boost). "All outlets" is the same order.
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export function generateMetadata(): Metadata {
  return { title: m.title, robots: { index: false } };
}

const link = "inline-flex min-h-11 items-center rounded-full bg-primary-soft px-4 text-sm font-semibold text-primary-soft-fg transition-[background-color] duration-150 ease-out hover:bg-primary-soft/70 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40";
const tab = "inline-flex min-h-11 items-center rounded-lg px-3 font-medium focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring";

export default async function NewsPage({ searchParams }: Props) {
  const scope = (await searchParams).scope === "all" ? "all" : "followed";
  return (
    <main id="main" tabIndex={-1} className="px-4 py-4 flex flex-col gap-4 focus:outline-none">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold tracking-tight text-fg">{m.title}</h1>
        <div className="flex flex-wrap gap-3">
          <Link href="/news/outlets" className={link}>{m.outlets}</Link>
          <Link href="/news/write" className={link}>{m.write}</Link>
          <Link href="/news/apply" className={link}>{m.apply}</Link>
        </div>
      </div>
      <nav aria-label={m.scopeLabel} className="flex gap-2">
        {(["followed", "all"] as const).map((s) => (
          <Link key={s} href={s === "all" ? "/news?scope=all" : "/news"} aria-current={scope === s ? "page" : undefined}
            className={`${tab} ${scope === s ? "bg-primary text-white" : "bg-surface text-fg ring-1 ring-line-strong"}`}>
            {m.scopes[s]}
          </Link>
        ))}
      </nav>
      <NewsList key={scope} scope={scope} />
    </main>
  );
}
