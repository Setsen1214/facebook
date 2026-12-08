"use client";

import Link from "next/link";
import { useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { DemoBadge } from "@/components/ui/DemoBadge";
import { VerifiedBadge } from "@/components/ui/VerifiedBadge";
import { CommentList } from "@/components/features/comments/CommentList";
import { formatRelative } from "@/lib/i18n/format";
import { feedCopy } from "@/lib/i18n/copy/feed";
import type { Post } from "@/types/post";
import { PostActions } from "./PostActions";
import { PostBody } from "./PostBody";
import { PostImages } from "./PostImages";
import { PostKindTag } from "./PostKindTag";
import { PostMenu } from "./PostMenu";
import { RepostBox } from "./RepostBox";
import { RepostedPost } from "./RepostedPost";

// One post (spec features M2 post card): author with badge (AC-M1-40), time, kind tag,
// text-only body (AC-M2-28), images, the reposted original, like/comment/repost and the
// menu (edit, delete, hide, mute, block, report). List callbacks update the parent list.

export type PostListEvents = {
  onFilter?: (keep: (post: Post) => boolean) => void;
  onChange?: (post: Post) => void;
  onCreated?: (post: Post) => void;
  onNotice?: (message: string) => void;
};

export function PostCard({ post, ...events }: { post: Post } & PostListEvents) {
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [reposting, setReposting] = useState(false);
  const titleId = `post-${post.id}-author`;
  return (
    <article aria-labelledby={titleId} data-testid="post-card" className="flex gap-3 border-b border-line px-4 py-4">
      <Avatar name={post.author.displayName} src={post.author.avatarUrl} />
      <div className="min-w-0 flex-1">
      <header className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 leading-tight">
            <Link id={titleId} href={`/u/${post.author.handle}`} className="font-bold text-fg hover:underline">
              {post.author.displayName}
            </Link>
            {post.author.verified && <VerifiedBadge compact />}
            <span className="text-fg-subtle">@{post.author.handle}</span>
            {post.author.isDemo && <DemoBadge />}
            <PostKindTag kind={post.kind} />
          </p>
          <p className="mt-0.5 text-sm text-fg-subtle">
            <time dateTime={post.createdAt}>{formatRelative(post.createdAt)}</time>
            {post.editedAt && <> · {feedCopy.edited}</>}
          </p>
        </div>
        <PostMenu post={post} {...events} />
      </header>
      {post.status !== "visible" && (
        <p role="note" className="mt-3 rounded-xl bg-warning-soft px-3 py-2 text-sm text-warning-fg">
          {feedCopy.moderated} {post.moderationReason ?? ""}
        </p>
      )}
      <PostBody text={post.body} className="mt-1.5 text-[15px] leading-relaxed" />
      <PostImages images={post.images} />
      {post.repostOf && <RepostedPost original={post.repostOf} />}
      <PostActions post={post} commentsOpen={commentsOpen} onToggleComments={() => setCommentsOpen((v) => !v)} onRepost={() => setReposting(true)} />
      {commentsOpen && <CommentList postId={post.id} />}
      {reposting && <RepostBox post={post} open onClose={() => setReposting(false)} onCreated={events.onCreated} onNotice={events.onNotice} />}
      </div>
    </article>
  );
}
