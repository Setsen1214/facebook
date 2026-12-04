"use client";

import Link from "next/link";
import { useState } from "react";
import { ActionMenu, type MenuItem } from "@/components/ui/ActionMenu";
import { Avatar } from "@/components/ui/Avatar";
import { VerifiedBadge } from "@/components/ui/VerifiedBadge";
import { PostBody } from "@/components/features/feed/PostBody";
import { ReportDialog } from "@/components/features/feed/ReportDialog";
import { useToggleLike } from "@/hooks/useToggleLike";
import { useViewer } from "@/hooks/useViewer";
import { formatRelative, t } from "@/lib/i18n/format";
import { feedCopy } from "@/lib/i18n/mn/feed";
import { deleteComment } from "@/server/actions/posts-comments.actions";
import type { Comment, CommentThread } from "@/types/comment";
import { CommentForm } from "./CommentForm";
import { ReplyList } from "./ReplyList";

// One comment (AC-M2-06): author with badge, text-only body, like, reply (top level only),
// report or delete. A thread shows its first 3 replies and can load the rest.
type Props = { comment: Comment | CommentThread; onRemoved: (id: string) => void; onReply?: (c: Comment) => void };

export function CommentItem({ comment, onRemoved, onReply }: Props) {
  const me = useViewer();
  const like = useToggleLike("comment", comment.id, { liked: comment.viewerLiked, count: comment.likeCount });
  const [replying, setReplying] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [allReplies, setAllReplies] = useState(false);
  const thread = "replies" in comment ? comment : null;
  const items: MenuItem[] = comment.author.id === me.id
    ? [{ label: feedCopy.delete, danger: true, onSelect: () => void deleteComment({ id: comment.id }).then((r) => r.ok && onRemoved(comment.id)) }]
    : [{ label: feedCopy.report, onSelect: () => setReporting(true) }];
  return (
    <div data-testid="comment" className="flex gap-2">
      <Avatar name={comment.author.displayName} src={comment.author.avatarUrl} size="sm" />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-1 rounded-lg bg-gray-100 px-3 py-2">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-sm font-semibold">
              <Link href={`/u/${comment.author.handle}`} className="hover:underline">{comment.author.displayName}</Link>
              {comment.author.verified && <VerifiedBadge compact />}
            </p>
            <PostBody text={comment.body} className="text-sm" />
            {comment.status !== "visible" && (
              <p role="note" className="mt-1 rounded bg-amber-100 p-1.5 text-xs text-amber-950">{feedCopy.moderated} {comment.moderationReason ?? ""}</p>
            )}
          </div>
          <ActionMenu label={feedCopy.moreMenu} items={items} />
        </div>
        <p className="flex flex-wrap items-center gap-1 text-xs text-gray-700">
          <time dateTime={comment.createdAt}>{formatRelative(comment.createdAt)}</time>
          <button type="button" aria-pressed={like.liked} onClick={() => void like.toggle()} className="min-h-11 px-2 font-medium hover:underline">
            {feedCopy.like} {like.count > 0 && like.count}
          </button>
          {thread && onReply && (
            <button type="button" aria-expanded={replying} onClick={() => setReplying((v) => !v)} className="min-h-11 px-2 font-medium hover:underline">{feedCopy.reply}</button>
          )}
        </p>
        {like.error && <p role="alert" className="text-xs text-red-700">{like.error}</p>}
        {thread && (
          <div className="mt-1 flex flex-col gap-2 border-l-2 border-gray-200 pl-3">
            {allReplies ? <ReplyList postId={comment.postId} parentId={comment.id} /> : thread.replies.map((r) => <CommentItem key={r.id} comment={r} onRemoved={onRemoved} />)}
            {thread.hasMoreReplies && !allReplies && (
              <button type="button" onClick={() => setAllReplies(true)} className="min-h-11 self-start text-sm font-medium text-blue-800 hover:underline">{feedCopy.moreReplies}</button>
            )}
            {replying && onReply && (
              <CommentForm postId={comment.postId} parentId={comment.id} autoFocus label={t(feedCopy.replyTo, { name: comment.author.displayName })}
                onCreated={(c) => { setReplying(false); onReply(c); }} />
            )}
          </div>
        )}
      </div>
      {reporting && <ReportDialog targetType="comment" targetId={comment.id} onClose={() => setReporting(false)} />}
    </div>
  );
}
