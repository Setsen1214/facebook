"use client";

import { useToggleLike } from "@/hooks/useToggleLike";
import { t } from "@/lib/i18n/format";
import { feedCopy } from "@/lib/i18n/mn/feed";
import { cn } from "@/lib/utils";
import type { Post } from "@/types/post";

// Like (toggle, optimistic, AC-M2-07), comments (disclosure) and repost (AC-M2-08).
export type PostActionsProps = { post: Post; commentsOpen: boolean; onToggleComments: () => void; onRepost: () => void };

const btn = "inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg px-2 text-sm font-medium hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500";

export function PostActions({ post, commentsOpen, onToggleComments, onRepost }: PostActionsProps) {
  const like = useToggleLike("post", post.id, { liked: post.viewerLiked, count: post.likeCount });
  return (
    <div className="mt-3 border-t border-gray-200 pt-1">
      <div className="flex gap-1">
        <button type="button" aria-pressed={like.liked} onClick={() => void like.toggle()} className={cn(btn, like.liked ? "text-blue-800" : "text-gray-800")}>
          <span aria-hidden="true">{like.liked ? "♥" : "♡"}</span>
          {feedCopy.like}
          <span className="sr-only">,</span>
          <span data-testid="like-count">{like.count}</span>
        </button>
        <button type="button" aria-expanded={commentsOpen} onClick={onToggleComments} className={cn(btn, "text-gray-800")}>
          <span aria-hidden="true">💬</span>
          {t(feedCopy.commentsLabel, { n: post.commentCount })}
        </button>
        <button type="button" onClick={onRepost} className={cn(btn, "text-gray-800")}>
          <span aria-hidden="true">↻</span>
          {feedCopy.repost}
        </button>
      </div>
      {like.error && <p role="alert" className="px-2 text-sm text-red-700">{like.error}</p>}
    </div>
  );
}
