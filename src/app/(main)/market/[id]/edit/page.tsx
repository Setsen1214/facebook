import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { ListingForm } from "@/components/features/market/ListingForm";
import { marketCopy as m } from "@/lib/i18n/copy/market";
import { getListing, listListingCategories } from "@/server/services/listings-query.service";

// /market/[id]/edit (spec features M3 updateListing): the seller edits an own listing
// (fields and photos: add, remove, reorder). Anyone else is sent back to the listing page;
// the update action and RLS also refuse rows of other sellers.
type Props = { params: Promise<{ id: string }> };

export function generateMetadata(): Metadata {
  return { title: m.editListing, robots: { index: false } };
}

export default async function EditListingPage({ params }: Props) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [res, categories] = await Promise.all([getListing(id), listListingCategories()]);
  if (!res.ok) {
    if (res.error.code === "NOT_FOUND") notFound();
    throw new Error(res.error.message);
  }
  if (!res.data.isMine || res.data.status === "removed") redirect(`/market/${id}`);
  if (!categories.ok) throw new Error(categories.error.message);
  return (
    <main id="main" tabIndex={-1} className="px-4 py-4 focus:outline-none">
      <h1 className="mb-3 text-xl font-bold tracking-tight text-fg">{m.editListing}</h1>
      <Card>
        <ListingForm categories={categories.data} listing={res.data} />
      </Card>
    </main>
  );
}
