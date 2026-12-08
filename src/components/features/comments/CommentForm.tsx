"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { LockedAction } from "@/components/features/verification/LockedAction";
import { useViewer } from "@/hooks/useViewer";
import { feedCopy } from "@/lib/i18n/copy/feed";
import { createComment } from "@/server/actions/posts-comments.actions";
import { COMMENT_BODY_MAX } from "@/server/validators/comments.schema";
import type { Comment } from "@/types/comment";

// New comment or reply (AC-M2-06, max 1000 characters). Replies only to top-level
// comments; unverified users see the reason (AC-M1-29). Rate limited on the server.
export type CommentFormProps = { postId: string; parentId?: string; label?: string; onCreated: (c: Comment) => void; autoFocus?: boolean };

export function CommentForm({ postId, parentId, label = feedCopy.commentPlaceholder, onCreated, autoFocus }: CommentFormProps) {
  const me = useViewer();
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  if (!me.canCreate) return <LockedAction hint={feedCopy.verifyToPost}>{feedCopy.comment}</LockedAction>;

  async function submit() {
    setPending(true);
    setError(null);
    const res = await createComment({ postId, parentId, body });
    setPending(false);
    if (!res.ok) return setError(res.error.fields?.body ?? res.error.fields?.parentId ?? res.error.message);
    setBody("");
    onCreated(res.data);
  }

  return (
    <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
      <Textarea label={label} hideLabel placeholder={label} value={body} rows={2} autoFocus={autoFocus} className="min-h-11"
        onChange={(e) => setBody(e.target.value)} counter={body.length > COMMENT_BODY_MAX * 0.8 ? { value: body.length, max: COMMENT_BODY_MAX } : undefined} error={error ?? undefined} />
      <Button type="submit" size="sm" loading={pending} disabled={!body.trim()} className="self-end">{feedCopy.send}</Button>
    </form>
  );
}
