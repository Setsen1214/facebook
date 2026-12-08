"use client";

import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";
import { InfiniteList } from "@/components/ui/InfiniteList";
import { useApiList } from "@/hooks/useApiList";
import { newsCopy as m } from "@/lib/i18n/copy/news";
import type { ArticleCard as Card } from "@/types/news";
import { ArticleCard } from "./ArticleCard";

// News list with infinite scroll (AC-M4-05, AC-M6-13): GET /api/news, newest first by
// publish date only. Followed scope by default; an outlet page passes `outlet`.
type Props = { scope?: "followed" | "all"; outlet?: string };

export function NewsList({ scope = "followed", outlet }: Props) {
  const list = useApiList<Card>("/news", outlet ? { outlet } : { scope });
  const empty = outlet ? (
    <EmptyState title={m.outletEmpty} />
  ) : scope === "followed" ? (
    <EmptyState title={m.feedEmpty} description={m.feedEmptyHint}
      action={<Link href="/news/outlets" className="inline-flex min-h-11 items-center rounded-full bg-primary-soft px-4 text-sm font-semibold text-primary-soft-fg transition-[background-color] duration-150 ease-out hover:bg-primary-soft/70 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40">{m.browseOutlets}</Link>} />
  ) : (
    <EmptyState title={m.allEmpty} />
  );
  return <InfiniteList list={list} label={outlet ? m.outletArticles : m.title} empty={empty} renderItem={(a) => <ArticleCard article={a} />} />;
}
