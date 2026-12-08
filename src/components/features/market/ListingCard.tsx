import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { DemoBadge } from "@/components/ui/DemoBadge";
import { t } from "@/lib/i18n/format";
import { marketCopy as m } from "@/lib/i18n/copy/market";
import { formatMnt } from "@/lib/money";
import type { Listing } from "@/types/market";

// One listing in the market grid or the seller's list (AC-M3-03): cover photo, title,
// price in ₮, city and condition. Demo rows carry a visible "Demo" label (AC-M6-16).
export function ListingCard({ listing, showStatus = false }: { listing: Listing; showStatus?: boolean }) {
  const cover = listing.imageUrls[0];
  return (
    <article className="overflow-hidden rounded-2xl border border-line bg-surface">
      <Link href={`/market/${listing.id}`} className="flex gap-3 p-3 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring">
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element -- public Storage URL; no image optimizer configured
          <img src={cover} alt={t(m.photo, { title: listing.title, n: 1 })} loading="lazy" className="size-24 shrink-0 rounded-lg bg-surface-2 object-cover outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10" />
        ) : (
          <span className="flex size-24 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-sm text-fg-muted">{m.noPhoto}</span>
        )}
        <span className="flex min-w-0 flex-col gap-1">
          <span className="truncate font-semibold text-fg">{listing.title}</span>
          <span className="text-lg font-bold text-fg">{formatMnt(listing.priceMnt)}</span>
          <span className="text-sm text-fg-muted">{listing.city} · {m.conditions[listing.condition]}</span>
          <span className="flex flex-wrap gap-1">
            {listing.isDemo && <DemoBadge />}
            {showStatus && <Badge tone={listing.status === "active" ? "success" : "neutral"}>{m.statuses[listing.status]}</Badge>}
          </span>
        </span>
      </Link>
    </article>
  );
}
