"use client";

import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";
import { InfiniteList } from "@/components/ui/InfiniteList";
import { useApiList } from "@/hooks/useApiList";
import { newsCopy as m } from "@/lib/i18n/mn/news";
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
      action={<Link href="/news/outlets" className="inline-flex min-h-11 items-center font-medium text-blue-800 underline">{m.browseOutlets}</Link>} />
  ) : (
    <EmptyState title={m.allEmpty} />
  );
  return <InfiniteList list={list} label={outlet ? m.outletArticles : m.title} empty={empty} renderItem={(a) => <ArticleCard article={a} />} />;
}
