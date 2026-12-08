"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Textarea } from "@/components/ui/Textarea";
import { LockedAction } from "@/components/features/verification/LockedAction";
import { useViewer } from "@/hooks/useViewer";
import { feedCopy } from "@/lib/i18n/copy/feed";
import { createPost } from "@/server/actions/posts.actions";
import type { Post } from "@/types/post";
import { RepostedPost } from "./RepostedPost";

// Repost with an optional comment (AC-M2-08): a new post that references the original.
// Hidden or removed originals are refused by the server. Unverified users see the reason.
export type RepostBoxProps = { post: Post; open: boolean; onClose: () => void; onCreated?: (post: Post) => void; onNotice?: (m: string) => void };

export function RepostBox({ post, open, onClose, onCreated, onNotice }: RepostBoxProps) {
  const me = useViewer();
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const original = post.repostOf && post.repostOf !== "unavailable" ? post.repostOf : post;

  async function submit() {
    setPending(true);
    setError(null);
    const res = await createPost({ repostOf: original.id, body });
    setPending(false);
    if (!res.ok) return setError(res.error.fields?.body ?? res.error.message);
    setBody("");
    onClose();
    onCreated?.(res.data);
    onNotice?.(feedCopy.reposted);
  }

  return (
    <Modal open={open} onClose={onClose} title={feedCopy.repostTitle}>
      <div className="flex flex-col gap-3">
        <Textarea label={feedCopy.repostPlaceholder} value={body} maxLength={2000} onChange={(e) => setBody(e.target.value)} error={error ?? undefined} />
        <RepostedPost original={original} />
        {me.canCreate ? (
          <Button onClick={() => void submit()} loading={pending}>{feedCopy.repost}</Button>
        ) : (
          <LockedAction hint={feedCopy.verifyToPost}>{feedCopy.repost}</LockedAction>
        )}
      </div>
    </Modal>
  );
}
