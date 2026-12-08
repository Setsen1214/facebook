"use client";

import { useState } from "react";
import { ActionMenu, type MenuItem } from "@/components/ui/ActionMenu";
import { useViewer } from "@/hooks/useViewer";
import { feedCopy } from "@/lib/i18n/copy/feed";
import { deletePost } from "@/server/actions/posts.actions";
import { block, mute } from "@/server/actions/social.actions";
import type { Post } from "@/types/post";
import { EditPostDialog } from "./EditPostDialog";
import type { PostListEvents } from "./PostCard";
import { ReportDialog } from "./ReportDialog";

// Post menu: own posts can be edited (15 minutes) and deleted; others can be hidden here,
// the author muted (AC-M2-16) or blocked (AC-M2-15), or the post reported (AC-M2-19).
// The server enforces the edit window and shows its message when it has passed.

export function PostMenu({ post, onFilter, onChange, onNotice }: { post: Post } & PostListEvents) {
  const me = useViewer();
  const [dialog, setDialog] = useState<"edit" | "report" | null>(null);
  const author = post.author.id;
  const notOwn = (p: Post) => p.author.id !== author;

  async function run(action: () => Promise<{ ok: boolean; error?: { message: string } }>, done: string, keep: (p: Post) => boolean) {
    const res = await action();
    if (!res.ok) return onNotice?.(res.error?.message ?? "");
    onFilter?.(keep);
    onNotice?.(done);
  }

  const items: MenuItem[] = author === me.id
    ? [
        { label: feedCopy.edit, onSelect: () => setDialog("edit") },
        { label: feedCopy.delete, danger: true, onSelect: () => {
          if (window.confirm(feedCopy.deleteConfirm)) void run(() => deletePost({ id: post.id }), feedCopy.deleted, (p) => p.id !== post.id);
        } },
      ]
    : [
        { label: feedCopy.hide, onSelect: () => { onFilter?.((p) => p.id !== post.id); onNotice?.(feedCopy.hidden); } },
        { label: feedCopy.mute, onSelect: () => void run(() => mute({ userId: author }), feedCopy.muted, notOwn) },
        { label: feedCopy.block, danger: true, onSelect: () => void run(() => block({ userId: author }), feedCopy.blocked, notOwn) },
        { label: feedCopy.report, onSelect: () => setDialog("report") },
      ];

  return (
    <>
      <ActionMenu label={feedCopy.moreMenu} items={items} />
      {dialog === "edit" && <EditPostDialog post={post} onClose={() => setDialog(null)} onSaved={(p) => onChange?.(p)} />}
      {dialog === "report" && <ReportDialog targetType="post" targetId={post.id} onClose={() => setDialog(null)} />}
    </>
  );
}
