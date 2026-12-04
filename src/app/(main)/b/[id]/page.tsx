import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { BusinessActions } from "@/components/features/directory/BusinessActions";
import { BusinessForm } from "@/components/features/directory/BusinessForm";
import { ProductList } from "@/components/features/directory/ProductList";
import { feedCopy } from "@/lib/i18n/mn/feed";
import { businessCopy as m } from "@/lib/i18n/mn/profile";
import { getBusiness, listCategories } from "@/server/services/businesses.service";
import { getMe } from "@/server/services/me.service";

// /b/[id] (spec features M2, AC-M2-02, AC-M2-03): business profile with category, city,
// contact button and products. The owner edits the profile and products here.
type Props = { params: Promise<{ id: string }> };

export const metadata: Metadata = { robots: { index: false } };

export default async function BusinessPage({ params }: Props) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [res, me] = await Promise.all([getBusiness(id), getMe()]);
  if (!res.ok) notFound();
  const { business, products } = res.data;
  const isOwner = me.ok && me.data.id === business.ownerId;
  const categories = isOwner ? await listCategories() : null;
  return (
    <main id="main" tabIndex={-1} className="mx-auto w-full max-w-xl px-3 focus:outline-none sm:px-0">
      <section aria-labelledby="business-name" className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex items-start gap-4">
          <Avatar name={business.name} src={business.avatarUrl} size="lg" />
          <div className="min-w-0">
            <h1 id="business-name" className="text-xl font-bold text-gray-900">{business.name}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-gray-700">
              {business.categoryName && <Badge>{business.categoryName}</Badge>}
              {business.city && <span>{business.city}</span>}
            </p>
          </div>
        </div>
        {business.status !== "visible" && <p role="note" className="mt-3 rounded bg-amber-100 p-2 text-sm text-amber-950">{feedCopy.moderated} {business.moderationReason ?? ""}</p>}
        {business.bio && <p className="mt-3 whitespace-pre-wrap break-words text-gray-900">{business.bio}</p>}
        <BusinessActions business={business} isOwner={isOwner} />
      </section>
      {isOwner && categories?.ok && (
        <details className="mt-4 rounded-xl border border-gray-200 bg-white p-4">
          <summary className="min-h-11 cursor-pointer font-medium text-gray-900">{m.editBusiness}</summary>
          <div className="mt-3"><BusinessForm categories={categories.data} business={business} /></div>
        </details>
      )}
      <ProductList businessId={business.id} initial={products} isOwner={isOwner} />
    </main>
  );
}
