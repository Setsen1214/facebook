"use client";

import { EmptyState } from "@/components/ui/EmptyState";
import { InfiniteList } from "@/components/ui/InfiniteList";
import { useApiList } from "@/hooks/useApiList";
import { feedCopy } from "@/lib/i18n/copy/feed";
import type { CommentThread } from "@/types/comment";
import { CommentForm } from "./CommentForm";
import { CommentItem } from "./CommentItem";

// Comments of one post (AC-M2-06): form on top, then top-level comments with their first
// 3 replies, paged through useInfiniteList (GET /api/comments).
export function CommentList({ postId }: { postId: string }) {
  const list = useApiList<CommentThread>("/comments", { postId });
  const addReply = (parentId: string) => (reply: CommentThread["replies"][number]) =>
    list.patch(parentId, (t) => ({ ...t, replies: [...t.replies, reply] }));
  return (
    <section aria-label={feedCopy.commentsTitle} className="mt-3 flex flex-col gap-3">
      <CommentForm postId={postId} onCreated={() => void list.refreshHead()} />
      <InfiniteList
        list={list}
        label={feedCopy.commentsTitle}
        pullToRefresh={false}
        empty={<EmptyState title={feedCopy.noComments} className="py-2" />}
        renderItem={(c) => <CommentItem comment={c} onRemoved={list.remove} onReply={addReply(c.id)} />}
      />
    </section>
  );
}
