"use client";

import { InfiniteList } from "@/components/ui/InfiniteList";
import { useApiList } from "@/hooks/useApiList";
import { feedCopy } from "@/lib/i18n/copy/feed";
import type { Comment } from "@/types/comment";
import { CommentItem } from "./CommentItem";

// All replies of one comment (GET /api/comments?parentId), paged through useInfiniteList.
export function ReplyList({ postId, parentId }: { postId: string; parentId: string }) {
  const list = useApiList<Comment>("/comments", { postId, parentId });
  return (
    <InfiniteList list={list} label={feedCopy.replies} pullToRefresh={false} className="flex flex-col gap-2"
      renderItem={(c) => <CommentItem comment={c} onRemoved={list.remove} />} />
  );
}
