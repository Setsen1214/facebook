import { t } from "@/lib/i18n/format";
import { marketCopy as m } from "@/lib/i18n/mn/market";

// Listing photo strip (AC-M3-02): up to 6, scrolls sideways on small screens. The strip
// is focusable so keyboard users can scroll it too.
export function ListingPhotos({ title, urls }: { title: string; urls: string[] }) {
  if (urls.length === 0) return null;
  return (
    <ul tabIndex={0} aria-label={m.photos} className="flex snap-x gap-2 overflow-x-auto pb-1 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500">
      {urls.map((url, i) => (
        <li key={url} className="w-4/5 shrink-0 snap-start sm:w-2/3">
          {/* eslint-disable-next-line @next/next/no-img-element -- public Storage URL; no image optimizer configured */}
          <img src={url} alt={t(m.photo, { title, n: i + 1 })} loading={i === 0 ? "eager" : "lazy"} className="aspect-[4/3] w-full rounded-lg bg-gray-100 object-cover" />
        </li>
      ))}
    </ul>
  );
}
