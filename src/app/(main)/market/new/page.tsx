import type { Metadata } from "next";
import { Card } from "@/components/ui/Card";
import { ListingForm } from "@/components/features/market/ListingForm";
import { LockedAction } from "@/components/features/verification/LockedAction";
import { marketCopy as m } from "@/lib/i18n/copy/market";
import { listListingCategories } from "@/server/services/listings-query.service";
import { getMe } from "@/server/services/me.service";

// /market/new (spec features M3, AC-M3-01, AC-M3-02): verified users create a listing;
// unverified users see the locked control with a link to /verify.
export function generateMetadata(): Metadata {
  return { title: m.newListing, robots: { index: false } };
}

export default async function NewListingPage() {
  const [me, categories] = await Promise.all([getMe(), listListingCategories()]);
  const allowed = me.ok && me.data.canCreate && categories.ok;
  return (
    <main id="main" tabIndex={-1} className="px-4 py-4 focus:outline-none">
      <h1 className="mb-3 text-xl font-bold tracking-tight text-fg">{m.newListing}</h1>
      <Card>
        {allowed ? (
          <ListingForm categories={categories.data} />
        ) : (
          <div className="flex flex-col gap-2">
            <h2 className="font-semibold text-fg">{m.lockedTitle}</h2>
            <LockedAction hint={m.lockedBody}>{m.newListing}</LockedAction>
          </div>
        )}
      </Card>
    </main>
  );
}
