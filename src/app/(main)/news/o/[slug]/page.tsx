import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/Badge";
import { FollowButton } from "@/components/features/news/FollowButton";
import { NewsList } from "@/components/features/news/NewsList";
import { newsCopy as m } from "@/lib/i18n/copy/news";
import { getOutletBySlug } from "@/server/services/outlets.service";

// /news/o/[slug] (spec features M4): one outlet with its articles, newest first.
type Props = { params: Promise<{ slug: string }> };

export function generateMetadata(): Metadata {
  return { robots: { index: false } };
}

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
    <main id="main" tabIndex={-1} className="px-4 py-4 flex flex-col gap-4 focus:outline-none">
      <header className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-4">
        <h1 className="text-xl font-bold tracking-tight text-fg">{o.name}</h1>
        <p className="flex flex-wrap gap-1">
          {o.status === "approved" && <Badge tone="success">{m.approvedBadge}</Badge>}
          {o.isDemo && <Badge tone="warning">{m.demo}</Badge>}
        </p>
        <p className="text-fg">{o.description}</p>
        {o.status === "approved" && <FollowButton outletId={o.id} name={o.name} following={o.following} />}
      </header>
      <h2 className="text-lg font-semibold text-fg">{m.outletArticles}</h2>
      <NewsList outlet={o.id} />
    </main>
  );
}
