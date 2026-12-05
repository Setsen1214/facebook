import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/Badge";
import { FollowButton } from "@/components/features/news/FollowButton";
import { NewsList } from "@/components/features/news/NewsList";
import { newsCopy as m } from "@/lib/i18n/mn/news";
import { getOutletBySlug } from "@/server/services/outlets.service";

// /news/o/[slug] (spec features M4): one outlet with its articles, newest first.
type Props = { params: Promise<{ slug: string }> };

export const metadata: Metadata = { robots: { index: false } };

export default async function OutletPage({ params }: Props) {
  const { slug } = await params;
  if (!/^[a-z0-9-]{2,60}$/.test(slug)) notFound();
  const res = await getOutletBySlug(slug);
  if (!res.ok) {
    if (res.error.code === "NOT_FOUND") notFound();
    throw new Error(res.error.message);
  }
  const o = res.data;
  return (
    <main id="main" tabIndex={-1} className="mx-auto flex w-full max-w-xl flex-col gap-4 px-3 focus:outline-none sm:px-0">
      <header className="flex flex-col gap-2 rounded-xl border border-gray-200 bg-white p-4">
        <h1 className="text-xl font-bold text-gray-900">{o.name}</h1>
        <p className="flex flex-wrap gap-1">
          {o.status === "approved" && <Badge tone="success">{m.approvedBadge}</Badge>}
          {o.isDemo && <Badge tone="warning">{m.demo}</Badge>}
        </p>
        <p className="text-gray-900">{o.description}</p>
        {o.status === "approved" && <FollowButton outletId={o.id} name={o.name} following={o.following} />}
      </header>
      <h2 className="text-lg font-semibold text-gray-900">{m.outletArticles}</h2>
      <NewsList outlet={o.id} />
    </main>
  );
}
