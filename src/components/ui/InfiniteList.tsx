"use client";

import type { ReactNode } from "react";
import type { InfiniteList as ListState } from "@/hooks/useInfiniteList";
import { listsCopy } from "@/lib/i18n/mn/lists";
import { Button } from "./Button";
import { CaughtUp } from "./CaughtUp";
import { EmptyState } from "./EmptyState";
import { InfiniteSentinel } from "./InfiniteSentinel";
import { PullToRefresh } from "./PullToRefresh";
import { SkeletonList } from "./Skeleton";

// The shared list frame for every cursor list (AC-M2-12, AC-M2-32): skeleton on the first
// load, items, next page when the sentinel is visible, a skeleton row while it loads,
// error with retry, "all caught up" at the end, the empty state, and pull-to-refresh.

export type InfiniteListProps<T> = {
  list: ListState<T>;
  label: string;
  renderItem: (item: T) => ReactNode;
  getKey?: (item: T) => string;
  skeleton?: ReactNode;
  empty?: ReactNode;
  /** False for lists inside another list (comments under a post). */
  pullToRefresh?: boolean;
  className?: string;
};

const keyOf = (item: unknown) => (item as { id: string }).id;

export function InfiniteList<T>({ list, label, renderItem, getKey = keyOf, skeleton, empty, pullToRefresh = true, className }: InfiniteListProps<T>) {
  const firstLoad = !list.loaded && list.status !== "error";
  const body = (
    <div aria-busy={list.status === "loading" || list.status === "refreshing"}>
      {firstLoad ? (skeleton ?? <SkeletonList rows={3} />) : null}
      {list.loaded && list.items.length === 0 && list.status !== "error" ? (empty ?? <EmptyState title={listsCopy.empty} />) : null}
      {list.items.length > 0 && (
        <ul aria-label={label} className={className ?? "flex flex-col gap-3"}>
          {list.items.map((item) => <li key={getKey(item)}>{renderItem(item)}</li>)}
        </ul>
      )}
      {list.loaded && list.status === "loading" && <SkeletonList rows={1} className="mt-3" />}
      {list.status === "error" && (
        <div role="alert" className="flex flex-col items-center gap-2 py-4 text-center text-gray-900">
          <p>{list.error ?? listsCopy.loadError}</p>
          <Button variant="secondary" size="sm" onClick={() => void list.retry()}>{listsCopy.retry}</Button>
        </div>
      )}
      {list.loaded && list.hasMore && <InfiniteSentinel onVisible={list.loadMore} disabled={list.status !== "idle"} />}
      {list.loaded && !list.hasMore && list.items.length > 0 && <CaughtUp />}
    </div>
  );
  if (!pullToRefresh) return body;
  return <PullToRefresh onRefresh={list.refresh} busy={list.status === "refreshing"}>{body}</PullToRefresh>;
}
