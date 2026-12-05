import { newsCopy as m } from "@/lib/i18n/mn/news";
import { isSafeHttpUrl } from "@/lib/safe-url";
import type { ArticleSource } from "@/types/news";

// Article sources (AC-M4-03): label and link, opened in a new tab without referrer or
// opener. Only http/https URLs are rendered as links (checked again here, defence in depth).
export function SourcesList({ sources }: { sources: ArticleSource[] }) {
  return (
    <section aria-labelledby="sources-heading" className="flex flex-col gap-2">
      <h2 id="sources-heading" className="text-lg font-semibold text-gray-900">{m.sources}</h2>
      <ol className="flex list-decimal flex-col gap-1 pl-6 text-gray-900">
        {sources.map((s, i) => (
          <li key={`${i}-${s.url}`}>
            {isSafeHttpUrl(s.url) ? (
              <a href={s.url} target="_blank" rel="noopener noreferrer nofollow" className="break-words font-medium text-blue-800 underline underline-offset-2">
                {s.label}
              </a>
            ) : (
              <span>{s.label}</span>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
