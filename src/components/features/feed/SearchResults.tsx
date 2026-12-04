"use client";

import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { EmptyState } from "@/components/ui/EmptyState";
import { InfiniteList } from "@/components/ui/InfiniteList";
import { VerifiedBadge } from "@/components/ui/VerifiedBadge";
import { BusinessCard } from "@/components/features/directory/BusinessCard";
import { useApiList } from "@/hooks/useApiList";
import { searchCopy as m } from "@/lib/i18n/mn/search";
import type { SearchType } from "@/server/validators/search.schema";
import type { SearchItem } from "@/types/search";
import { PostCard } from "./PostCard";

// Search results (AC-M2-13): GET /api/search pages through useInfiniteList; one item kind
// per tab. Nothing is requested until the query has at least 2 characters.
const idOf = (i: SearchItem) => (i.type === "person" ? i.person.id : i.type === "post" ? i.post.id : i.business.id);

function Item({ item }: { item: SearchItem }) {
  if (item.type === "post") return <PostCard post={item.post} />;
  if (item.type === "business") return <BusinessCard business={item.business} />;
  const p = item.person;
  return (
    <div data-testid="person-result" className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-3">
      <Avatar name={p.displayName} src={p.avatarUrl} />
      <div className="min-w-0">
        <p className="flex items-center gap-1.5 font-semibold text-gray-900">
          <Link href={`/u/${p.handle}`} className="hover:underline">{p.displayName}</Link>
          {p.verified && <VerifiedBadge compact />}
        </p>
        <p className="text-sm text-gray-700">@{p.handle}{p.city && <> · {p.city}</>}</p>
      </div>
    </div>
  );
}

export function SearchResults({ q, type, kind }: { q: string; type: SearchType; kind?: string }) {
  const ready = q.trim().length >= 2;
  const list = useApiList<SearchItem>("/search", { q, type, kind }, { enabled: ready, getId: idOf });
  if (!ready) return <p className="py-6 text-center text-gray-700">{m.minChars}</p>;
  return <InfiniteList list={list} label={m.results} getKey={idOf} empty={<EmptyState title={m.noResults} />} renderItem={(i) => <Item item={i} />} />;
}
