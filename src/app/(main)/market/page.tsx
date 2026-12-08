import type { Metadata } from "next";
import Link from "next/link";
import { ListingFilters, type ListingFilterValues } from "@/components/features/market/ListingFilters";
import { ListingResults } from "@/components/features/market/ListingResults";
import { LockedAction } from "@/components/features/verification/LockedAction";
import { marketCopy as m } from "@/lib/i18n/copy/market";
import { listListingCategories } from "@/server/services/listings-query.service";
import { getMe } from "@/server/services/me.service";

// /market (spec features M3, AC-M3-01, AC-M3-03): filters in the URL, combined with AND,
// infinite scroll. Unverified users see the sell action locked with a link to /verify.
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export function generateMetadata(): Metadata {
  return { title: m.title, robots: { index: false } };
}

const KEYS = ["q", "category", "city", "condition", "minPrice", "maxPrice", "sort"] as const;
const link = "inline-flex min-h-11 items-center rounded-full bg-primary-soft px-4 text-sm font-semibold text-primary-soft-fg transition-[background-color] duration-150 ease-out hover:bg-primary-soft/70 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40";

function filtersOf(sp: Record<string, string | string[] | undefined>): ListingFilterValues {
  const out: ListingFilterValues = {};
  for (const k of KEYS) {
    const v = sp[k];
    const text = (Array.isArray(v) ? v[0] : v)?.trim().slice(0, 80);
    if (text) out[k] = text;
  }
  return out;
}

export default async function MarketPage({ searchParams }: Props) {
  const filters = filtersOf(await searchParams);
  const [me, categories] = await Promise.all([getMe(), listListingCategories()]);
  const canSell = me.ok && me.data.canCreate;
  return (
    <main id="main" tabIndex={-1} className="px-4 py-4 flex flex-col gap-4 focus:outline-none">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold tracking-tight text-fg">{m.title}</h1>
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/market/mine" className={link}>{m.myListings}</Link>
          {canSell ? <Link href="/market/new" className={link}>{m.newListing}</Link> : <LockedAction hint={m.lockedBody}>{m.newListing}</LockedAction>}
        </div>
      </div>
      <ListingFilters categories={categories.ok ? categories.data : []} values={filters} />
      <ListingResults filters={filters} />
    </main>
  );
}
