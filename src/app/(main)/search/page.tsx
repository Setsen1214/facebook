import type { Metadata } from "next";
import { SearchResults } from "@/components/features/feed/SearchResults";
import { SearchTabs } from "@/components/features/feed/SearchTabs";
import { searchCopy as m } from "@/lib/i18n/mn/search";
import { POST_KINDS } from "@/server/validators/posts.schema";
import { SEARCH_TYPES, type SearchType } from "@/server/validators/search.schema";

// /search?q=&type=people|posts|businesses&kind= (spec features M2, AC-M2-05, AC-M2-13).
type Props = { searchParams: Promise<{ q?: string; type?: string; kind?: string }> };

export const metadata: Metadata = { title: m.title, robots: { index: false } };

export default async function SearchPage({ searchParams }: Props) {
  const sp = await searchParams;
  const q = (sp.q ?? "").slice(0, 80);
  const type: SearchType = (SEARCH_TYPES as readonly string[]).includes(sp.type ?? "") ? (sp.type as SearchType) : "posts";
  const kind = type === "posts" && (POST_KINDS as readonly string[]).includes(sp.kind ?? "") ? sp.kind : undefined;
  return (
    <main id="main" tabIndex={-1} className="mx-auto flex w-full max-w-xl flex-col gap-4 px-3 focus:outline-none sm:px-0">
      <h1 className="text-xl font-bold text-gray-900">{m.title}</h1>
      <SearchTabs q={q} type={type} kind={kind} />
      <SearchResults q={q} type={type} kind={kind} />
    </main>
  );
}
