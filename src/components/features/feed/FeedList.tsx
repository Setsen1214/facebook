"use client";

import Link from "next/link";
import { useState } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { InfiniteList } from "@/components/ui/InfiniteList";
import { Toast } from "@/components/ui/Toast";
import { useFeed } from "@/hooks/useFeed";
import { feedCopy } from "@/lib/i18n/copy/feed";
import type { Post } from "@/types/post";
import { FeedSkeleton } from "./FeedSkeleton";
import { PostCard } from "./PostCard";
import { PostComposer } from "./PostComposer";

// The home feed (AC-M2-10..12): composer on top, then the infinite list with skeletons,
// pull-to-refresh, "all caught up", empty state with a link to find people, and retry.
export function FeedList() {
  const list = useFeed();
  const [notice, setNotice] = useState<string | null>(null);
  const created = (post: Post) => {
    void list.refreshHead();
    setNotice(post.repostOf ? feedCopy.reposted : feedCopy.published);
  };
  return (
    <div className="flex flex-col">
      <PostComposer onCreated={created} />
      <InfiniteList
        list={list}
        label={feedCopy.title}
        className="flex flex-col"
        skeleton={<FeedSkeleton />}
        empty={<EmptyState title={feedCopy.empty} description={feedCopy.emptyHint} action={<Link href="/search?type=people" className="font-medium text-link underline">{feedCopy.findPeople}</Link>} />}
        renderItem={(post) => (
          <PostCard post={post} onFilter={list.filter} onChange={(p) => list.patch(p.id, () => p)} onCreated={created} onNotice={setNotice} />
        )}
      />
      {notice && <Toast message={notice} onClose={() => setNotice(null)} />}
    </div>
  );
}
