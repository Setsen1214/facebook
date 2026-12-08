"use client";

import { useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { LockedAction } from "@/components/features/verification/LockedAction";
import { useImageUploads } from "@/hooks/useImageUploads";
import { useViewer } from "@/hooks/useViewer";
import { feedCopy } from "@/lib/i18n/copy/feed";
import { createPost } from "@/server/actions/posts.actions";
import { POST_BODY_MAX, POST_IMAGES_MAX, POST_KINDS } from "@/server/validators/posts.schema";
import type { Post, PostKind } from "@/types/post";
import { ImagePicker } from "./ImagePicker";

// New post (AC-M2-04, AC-M2-05): text up to 2000 characters with a counter, up to 4
// images, a kind. Unverified users see the disabled control with the reason (AC-M1-29).
export function PostComposer({ onCreated }: { onCreated: (post: Post) => void }) {
  const me = useViewer();
  const uploads = useImageUploads("post", POST_IMAGES_MAX);
  const [body, setBody] = useState("");
  const [kind, setKind] = useState<PostKind>("post");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit() {
    if (uploads.busy) return setError(feedCopy.waitForUploads);
    setPending(true);
    setError(null);
    const res = await createPost({ body, kind, imagePaths: uploads.paths });
    setPending(false);
    if (!res.ok) return setError(res.error.fields?.body ?? res.error.fields?.imagePaths ?? res.error.message);
    setBody("");
    setKind("post");
    uploads.reset();
    onCreated(res.data);
  }

  return (
    <section aria-label={feedCopy.composerLabel} className="flex gap-3 border-b border-line px-4 py-4">
      <Avatar name={me.displayName || "?"} src={me.avatarUrl} className="max-sm:hidden" />
      <form className="flex min-w-0 flex-1 flex-col gap-3" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <Textarea
          label={feedCopy.composerLabel}
          hideLabel
          placeholder={feedCopy.composerPlaceholder}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          counter={{ value: body.length, max: POST_BODY_MAX }}
          error={error ?? undefined}
          disabled={!me.canCreate}
          className="min-h-24 resize-none border-transparent bg-surface-2 text-[17px] focus-visible:bg-surface"
        />
        {me.canCreate && <ImagePicker images={uploads.images} max={POST_IMAGES_MAX} onAdd={uploads.add} onRemove={uploads.remove} />}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="flex items-center gap-2 text-sm font-medium text-fg-muted">
            <span className="max-sm:sr-only">{feedCopy.postKind}</span>
            <select value={kind} onChange={(e) => setKind(e.target.value as PostKind)} disabled={!me.canCreate} className="min-h-11 rounded-full border border-line-strong/60 bg-surface px-3 text-sm">
              {POST_KINDS.map((k) => <option key={k} value={k}>{feedCopy.kinds[k]}</option>)}
            </select>
          </label>
          {me.canCreate ? (
            <Button type="submit" loading={pending} disabled={body.length > POST_BODY_MAX}>{pending ? feedCopy.publishing : feedCopy.publish}</Button>
          ) : (
            <LockedAction hint={feedCopy.verifyToPost}>{feedCopy.publish}</LockedAction>
          )}
        </div>
      </form>
    </section>
  );
}
