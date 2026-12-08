"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { InfiniteList } from "@/components/ui/InfiniteList";
import { BusinessCard } from "@/components/features/directory/BusinessCard";
import { PostCard } from "@/components/features/feed/PostCard";
import { useApiList } from "@/hooks/useApiList";
import { profileCopy as m } from "@/lib/i18n/copy/profile";
import type { Business } from "@/types/business";
import type { Post } from "@/types/post";

// Profile tabs (spec features M2): posts (GET /api/posts?authorId, infinite) and
// businesses. Tabs pattern: arrow keys move between tabs, the panel follows.
const TABS = ["posts", "businesses"] as const;
type Tab = (typeof TABS)[number];

export function ProfileTabs({ userId, businesses }: { userId: string; businesses: Business[] }) {
  const [tab, setTab] = useState<Tab>("posts");
  const refs = useRef<Record<Tab, HTMLButtonElement | null>>({ posts: null, businesses: null });
  const posts = useApiList<Post>("/posts", { authorId: userId });

  function onKey(e: KeyboardEvent) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const next = TABS[(TABS.indexOf(tab) + 1) % TABS.length] ?? "posts";
    setTab(next);
    refs.current[next]?.focus();
  }

  return (
    <div className="mt-4">
      <div role="tablist" aria-label={m.tabsLabel} className="flex border-b border-line" onKeyDown={onKey}>
        {TABS.map((t) => (
          <button key={t} ref={(el) => { refs.current[t] = el; }} id={`tab-${t}`} role="tab" type="button" aria-selected={tab === t}
            aria-controls={`panel-${t}`} tabIndex={tab === t ? 0 : -1} onClick={() => setTab(t)}
            className={`min-h-11 flex-1 border-b-2 font-medium ${tab === t ? "border-primary text-link" : "border-transparent text-fg-muted"}`}>
            {t === "posts" ? m.tabPosts : m.tabBusinesses}
          </button>
        ))}
      </div>
      <div id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`} className="pt-4">
        {tab === "posts" ? (
          <InfiniteList list={posts} label={m.tabPosts} className="-mx-4 flex flex-col border-t border-line" empty={<EmptyState title={m.noPosts} />}
            renderItem={(p) => <PostCard post={p} onFilter={posts.filter} onChange={(x) => posts.patch(x.id, () => x)} />} />
        ) : businesses.length === 0 ? (
          <EmptyState title={m.noBusinesses} />
        ) : (
          <ul className="flex flex-col gap-3">{businesses.map((b) => <li key={b.id}><BusinessCard business={b} /></li>)}</ul>
        )}
      </div>
    </div>
  );
}
