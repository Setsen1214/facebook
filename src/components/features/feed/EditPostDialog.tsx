"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Textarea } from "@/components/ui/Textarea";
import { feedCopy } from "@/lib/i18n/copy/feed";
import { editPost } from "@/server/actions/posts.actions";
import type { Post } from "@/types/post";

// Edit own post text within 15 minutes (AC-M2-04 edit window; the server decides).
export function EditPostDialog({ post, onClose, onSaved }: { post: Post; onClose: () => void; onSaved: (post: Post) => void }) {
  const [body, setBody] = useState(post.body);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function save() {
    setPending(true);
    const res = await editPost({ id: post.id, body });
    setPending(false);
    if (!res.ok) return setError(res.error.fields?.body ?? res.error.message);
    onSaved(res.data);
    onClose();
  }

  return (
    <Modal open onClose={onClose} title={feedCopy.editTitle}>
      <div className="flex flex-col gap-3">
        <Textarea label={feedCopy.composerLabel} value={body} onChange={(e) => setBody(e.target.value)} counter={{ value: body.length, max: 2000 }} error={error ?? undefined} />
        <Button onClick={() => void save()} loading={pending}>{feedCopy.edit}</Button>
      </div>
    </Modal>
  );
}
