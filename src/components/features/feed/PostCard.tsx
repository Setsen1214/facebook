"use client";

import Link from "next/link";
import { useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { DemoBadge } from "@/components/ui/DemoBadge";
import { VerifiedBadge } from "@/components/ui/VerifiedBadge";
import { CommentList } from "@/components/features/comments/CommentList";
import { formatRelative } from "@/lib/i18n/format";
import { feedCopy } from "@/lib/i18n/mn/feed";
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
    <article aria-labelledby={titleId} data-testid="post-card" className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <header className="flex items-start gap-3">
        <Avatar name={post.author.displayName} src={post.author.avatarUrl} />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-1.5">
            <Link id={titleId} href={`/u/${post.author.handle}`} className="font-semibold text-gray-900 hover:underline">
              {post.author.displayName}
            </Link>
            {post.author.verified && <VerifiedBadge compact />}
            {post.author.isDemo && <DemoBadge />}
            <PostKindTag kind={post.kind} />
          </p>
          <p className="text-sm text-gray-700">
            <time dateTime={post.createdAt}>{formatRelative(post.createdAt)}</time>
            {post.editedAt && <> · {feedCopy.edited}</>}
          </p>
        </div>
        <PostMenu post={post} {...events} />
      </header>
      {post.status !== "visible" && (
        <p role="note" className="mt-3 rounded-lg bg-amber-100 p-2 text-sm text-amber-950">
          {feedCopy.moderated} {post.moderationReason ?? ""}
        </p>
      )}
      <PostBody text={post.body} className="mt-3" />
      <PostImages images={post.images} />
      {post.repostOf && <RepostedPost original={post.repostOf} />}
      <PostActions post={post} commentsOpen={commentsOpen} onToggleComments={() => setCommentsOpen((v) => !v)} onRepost={() => setReposting(true)} />
      {commentsOpen && <CommentList postId={post.id} />}
      {reposting && <RepostBox post={post} open onClose={() => setReposting(false)} onCreated={events.onCreated} onNotice={events.onNotice} />}
    </article>
  );
}
