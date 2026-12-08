import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DealPanel } from "@/components/features/market/DealPanel";
import { ReviewForm } from "@/components/features/market/ReviewForm";
import { t } from "@/lib/i18n/format";
import { marketCopy as m } from "@/lib/i18n/copy/market";
import { getDeal } from "@/server/services/deals.service";

// /deals/[id] (spec features M3, AC-M3-05, AC-M3-06): both confirmations, then one review
// per party. Only the two parties see the deal (RLS); others get 404.
type Props = { params: Promise<{ id: string }> };

export function generateMetadata(): Metadata {
  return { title: m.deal.title, robots: { index: false } };
}

export default async function DealPage({ params }: Props) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const res = await getDeal(id);
  if (!res.ok) {
    if (res.error.code === "NOT_FOUND") notFound();
    throw new Error(res.error.message);
  }
  const { deal, listingTitle, role, reviews } = res.data;
  const uid = role === "seller" ? deal.sellerId : deal.buyerId;
  const reviewed = reviews.some((r) => r.authorId === uid);
  return (
    <main id="main" tabIndex={-1} className="px-4 py-4 flex flex-col gap-4 focus:outline-none">
      <h1 className="text-xl font-bold tracking-tight text-fg">{m.deal.title}: {listingTitle ?? "—"}</h1>
      <p className="text-sm text-fg-muted">
        {role === "seller" ? m.deal.asSeller : m.deal.asBuyer} ·{" "}
        <Link href={`/market/${deal.listingId}`} className="font-medium text-link underline">{listingTitle ?? m.title}</Link>
      </p>
      <DealPanel deal={deal} role={role} />
      {deal.completedAt && (reviewed ? <p role="status" className="text-fg">{m.review.done}</p> : <ReviewForm dealId={deal.id} />)}
      {reviews.length > 0 && (
        <section aria-labelledby="reviews-heading" className="flex flex-col gap-2">
          <h2 id="reviews-heading" className="font-semibold text-fg">{m.review.list}</h2>
          <ul className="flex flex-col gap-2">
            {reviews.map((r) => (
              <li key={r.id} className="rounded-xl border border-line bg-surface p-3">
                <p className="font-medium text-fg">{t(m.review.starLabel, { n: r.stars })}</p>
                {r.body && <p className="text-fg">{r.body}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
