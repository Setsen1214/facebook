import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { DemoBadge } from "@/components/ui/DemoBadge";
import { t } from "@/lib/i18n/format";
import { marketCopy as m } from "@/lib/i18n/mn/market";
import { formatMnt } from "@/lib/money";
import type { Listing } from "@/types/market";

// One listing in the market grid or the seller's list (AC-M3-03): cover photo, title,
// price in ₮, city and condition. Demo rows carry a visible "Demo" label (AC-M6-16).
export function ListingCard({ listing, showStatus = false }: { listing: Listing; showStatus?: boolean }) {
  const cover = listing.imageUrls[0];
  return (
    <article className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
      <Link href={`/market/${listing.id}`} className="flex gap-3 p-3 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500">
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element -- public Storage URL; no image optimizer configured
          <img src={cover} alt={t(m.photo, { title: listing.title, n: 1 })} loading="lazy" className="size-24 shrink-0 rounded-lg bg-gray-100 object-cover" />
        ) : (
          <span className="flex size-24 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-sm text-gray-700">{m.noPhoto}</span>
        )}
        <span className="flex min-w-0 flex-col gap-1">
          <span className="truncate font-semibold text-gray-900">{listing.title}</span>
          <span className="text-lg font-bold text-gray-900">{formatMnt(listing.priceMnt)}</span>
          <span className="text-sm text-gray-700">{listing.city} · {m.conditions[listing.condition]}</span>
          <span className="flex flex-wrap gap-1">
            {listing.isDemo && <DemoBadge />}
            {showStatus && <Badge tone={listing.status === "active" ? "success" : "neutral"}>{m.statuses[listing.status]}</Badge>}
          </span>
        </span>
      </Link>
    </article>
  );
}
