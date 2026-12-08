"use client";

import { Icon } from "@/components/ui/Icon";
import { useToggleLike } from "@/hooks/useToggleLike";
import { t } from "@/lib/i18n/format";
import { feedCopy } from "@/lib/i18n/copy/feed";
import { cn } from "@/lib/utils";
import type { Post } from "@/types/post";

// Like (toggle, optimistic, AC-M2-07), comments (disclosure) and repost (AC-M2-08).
export type PostActionsProps = { post: Post; commentsOpen: boolean; onToggleComments: () => void; onRepost: () => void };

const btn = "inline-flex min-h-11 items-center gap-1.5 rounded-full px-2.5 text-sm font-medium tabular-nums transition-[background-color,color] duration-150 ease-out focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40";

export function PostActions({ post, commentsOpen, onToggleComments, onRepost }: PostActionsProps) {
  const like = useToggleLike("post", post.id, { liked: post.viewerLiked, count: post.likeCount });
  return (
    <div className="mt-1.5">
      <div className="-ml-2.5 flex flex-wrap gap-4">
        <button type="button" aria-pressed={like.liked} onClick={() => void like.toggle()} className={cn(btn, like.liked ? "text-danger hover:bg-danger-soft" : "text-fg-subtle hover:bg-danger-soft hover:text-danger")}>
          <Icon name="heart" size={18} filled={like.liked} />
          <span className="sr-only">{feedCopy.like},</span>
          <span data-testid="like-count">{like.count}</span>
        </button>
        <button type="button" aria-expanded={commentsOpen} onClick={onToggleComments} className={cn(btn, "text-fg-subtle hover:bg-primary-soft hover:text-link")}>
          <Icon name="comment" size={18} />
          <span className="sr-only">{t(feedCopy.commentsLabel, { n: post.commentCount })}</span>
          <span aria-hidden="true">{post.commentCount}</span>
        </button>
        <button type="button" onClick={onRepost} className={cn(btn, "text-fg-subtle hover:bg-success-soft hover:text-success")}>
          <Icon name="repost" size={18} />
          <span className="max-sm:sr-only">{feedCopy.repost}</span>
        </button>
      </div>
      {like.error && <p role="alert" className="px-2 text-sm text-danger">{like.error}</p>}
    </div>
  );
}
