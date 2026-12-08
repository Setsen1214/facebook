"use client";

import { InfiniteList } from "@/components/ui/InfiniteList";
import { EmptyState } from "@/components/ui/EmptyState";
import { useApiList } from "@/hooks/useApiList";
import { teenCopy as m } from "@/lib/i18n/copy/teen";
import type { TeenPost } from "@/types/teen";
import { TeenComposer } from "./TeenComposer";
import { TeenPostCard } from "./TeenPostCard";

// Teen feed (AC-M5-12, AC-M6-13): GET /api/teen/feed through the shared infinite list,
// optionally one group's posts. With `composer`, a new post reloads the first page.
type Props = { groupId?: string; label?: string; composer?: boolean };

export function TeenFeed({ groupId, label = m.feedLabel, composer = false }: Props) {
  const list = useApiList<TeenPost>("/teen/feed", groupId ? { groupId } : {});
  return (
    <div className="flex flex-col gap-3">
      {composer && <TeenComposer groupId={groupId} onPosted={() => void list.refreshHead()} />}
      <InfiniteList list={list} label={label} empty={<EmptyState title={m.feedEmpty} />} renderItem={(post) => <TeenPostCard post={post} />} />
    </div>
  );
}
