import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { feedCopy } from "@/lib/i18n/mn/feed";
import { searchCopy as m } from "@/lib/i18n/mn/search";
import { cn } from "@/lib/utils";
import { POST_KINDS } from "@/server/validators/posts.schema";
import { SEARCH_TYPES, type SearchType } from "@/server/validators/search.schema";

// Search box, type tabs (people, posts, businesses) and the post kind filter (AC-M2-05,
// AC-M2-13). A GET form and links: the URL holds the query, no JavaScript needed.
type Props = { q: string; type: SearchType; kind?: string };

const href = (q: string, type: SearchType) => `/search?${new URLSearchParams({ q, type })}`;

export function SearchTabs({ q, type, kind }: Props) {
  return (
    <div className="flex flex-col gap-3">
      <form method="get" action="/search" role="search" className="flex gap-2">
        <input type="hidden" name="type" value={type} />
        <label htmlFor="search-q" className="sr-only">{m.label}</label>
        <input id="search-q" name="q" type="search" defaultValue={q} minLength={2} maxLength={80} placeholder={m.placeholder}
          className="min-h-11 min-w-0 flex-1 rounded-lg border border-gray-500 bg-white px-3 text-base" />
        <Button type="submit">{m.submit}</Button>
      </form>
      <nav aria-label={m.tabsLabel}>
        <ul className="flex border-b border-gray-200">
          {SEARCH_TYPES.map((t) => (
            <li key={t} className="flex-1">
              <Link href={href(q, t)} aria-current={t === type ? "page" : undefined}
                className={cn("flex min-h-11 items-center justify-center border-b-2 font-medium", t === type ? "border-blue-700 text-blue-800" : "border-transparent text-gray-700")}>
                {m.tabs[t]}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {type === "posts" && (
        <form method="get" action="/search" className="flex items-end gap-2">
          <input type="hidden" name="q" value={q} />
          <input type="hidden" name="type" value="posts" />
          <label className="flex flex-1 flex-col gap-1 text-sm font-medium text-gray-900">
            {m.kindFilter}
            <select name="kind" defaultValue={kind ?? ""} className="min-h-11 rounded-lg border border-gray-500 bg-white px-2 text-base">
              <option value="">{m.kindAll}</option>
              {POST_KINDS.map((k) => <option key={k} value={k}>{feedCopy.kinds[k]}</option>)}
            </select>
          </label>
          <Button type="submit" variant="secondary">{m.submit}</Button>
        </form>
      )}
    </div>
  );
}
