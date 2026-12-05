import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { VerifiedBadge } from "@/components/ui/VerifiedBadge";
import { ContactSeller } from "@/components/features/market/ContactSeller";
import { ListingPhotos } from "@/components/features/market/ListingPhotos";
import { MarkSoldButton } from "@/components/features/market/MarkSoldButton";
import { TrustPanel } from "@/components/features/profile/TrustPanel";
import { marketCopy as m } from "@/lib/i18n/mn/market";
import { formatMnt } from "@/lib/money";
import { getListing } from "@/server/services/listings-query.service";
import { getTrust } from "@/server/services/trust.service";

// /market/[id] (spec features M3, AC-M3-04, AC-M3-07): photos, price in ₮, seller with the
// verified badge and trust score, contact and deal actions; the seller can mark it sold.
type Props = { params: Promise<{ id: string }> };

export const metadata: Metadata = { robots: { index: false } };

export default async function ListingPage({ params }: Props) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const res = await getListing(id);
  if (!res.ok) {
    if (res.error.code === "NOT_FOUND") notFound();
    throw new Error(res.error.message);
  }
  const l = res.data;
  const trust = await getTrust(l.sellerId);
  return (
    <main id="main" tabIndex={-1} className="mx-auto flex w-full max-w-xl flex-col gap-4 px-3 focus:outline-none sm:px-0">
      <ListingPhotos title={l.title} urls={l.imageUrls} />
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-bold text-gray-900">{l.title}</h1>
        <p className="text-2xl font-bold text-gray-900">{formatMnt(l.priceMnt)}</p>
        <p className="text-sm text-gray-700">{[l.categoryName, l.city, m.conditions[l.condition]].filter(Boolean).join(" · ")}</p>
        <p className="flex flex-wrap gap-1">
          {l.isDemo && <Badge tone="warning">{m.demo}</Badge>}
          {l.status !== "active" && <Badge>{m.statuses[l.status]}</Badge>}
        </p>
      </div>
      {l.description && <p className="whitespace-pre-line text-gray-900">{l.description}</p>}
      <section aria-labelledby="seller-heading" className="flex flex-col gap-2 rounded-xl border border-gray-200 bg-white p-4">
        <h2 id="seller-heading" className="text-sm font-medium text-gray-700">{m.seller}</h2>
        <Link href={`/u/${l.seller.handle}`} className="flex min-h-11 items-center gap-3 font-semibold text-gray-900 underline-offset-4 hover:underline">
          <Avatar name={l.seller.displayName} src={l.seller.avatarUrl} />
          {l.seller.displayName}
          {l.seller.verified && <VerifiedBadge compact />}
        </Link>
        <TrustPanel trust={trust.ok ? trust.data : null} />
      </section>
      {l.isMine ? (
        <div className="flex flex-wrap items-center gap-3">
          <MarkSoldButton id={l.id} status={l.status} />
          <Link href={`/market/${l.id}/edit`} className="inline-flex min-h-11 items-center font-medium text-blue-800 underline">{m.edit}</Link>
          <Link href="/deals" className="inline-flex min-h-11 items-center font-medium text-blue-800 underline">{m.dealsLink}</Link>
        </div>
      ) : (
        l.status === "active" && <ContactSeller listingId={l.id} isMine={l.isMine} viewerVerified={l.viewerVerified} />
      )}
    </main>
  );
}
