"use client";

import { EmptyState } from "@/components/ui/EmptyState";
import { InfiniteList } from "@/components/ui/InfiniteList";
import { useApiList } from "@/hooks/useApiList";
import { marketCopy as m } from "@/lib/i18n/copy/market";
import type { Listing } from "@/types/market";
import type { ListingFilterValues } from "./ListingFilters";
import { ListingCard } from "./ListingCard";

// Market results (AC-M3-03): GET /api/listings with the URL filters, infinite scroll.
export function ListingResults({ filters }: { filters: ListingFilterValues }) {
  const list = useApiList<Listing>("/listings", filters);
  return (
    <InfiniteList list={list} label={m.title} empty={<EmptyState title={m.empty} />}
      renderItem={(listing) => <ListingCard listing={listing} />} />
  );
}
