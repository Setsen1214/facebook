"use client";

import { Badge } from "@/components/ui/Badge";
import { DemoBadge } from "@/components/ui/DemoBadge";
import { formatRelative } from "@/lib/i18n/format";
import { teenCopy as m } from "@/lib/i18n/copy/teen";
import type { TeenPost } from "@/types/teen";
import { TeenComments } from "./TeenComments";
import { TeenReportButton } from "./TeenReportButton";

// One teen post (AC-M5-12): author, kind, text, images (signed URLs, 10 min), "pending
// review" on the author's own image posts, comments and the urgent report button.
export function TeenPostCard({ post }: { post: TeenPost }) {
  return (
    <article className="rounded-xl border border-teen-soft-line bg-surface p-4 shadow-sm" aria-label={post.authorName}>
      <header className="mb-2 flex flex-wrap items-center gap-2">
        <span className="font-semibold text-fg">{post.authorName}</span>
        <Badge>{m.kinds[post.kind]}</Badge>
        {post.isDemo && <DemoBadge />}
        {post.status === "pending" && <Badge tone="warning">{m.pendingReview}</Badge>}
        <time dateTime={post.createdAt} className="ml-auto text-sm text-fg-muted">{formatRelative(post.createdAt)}</time>
      </header>
      <p className="whitespace-pre-wrap break-words text-fg">{post.body}</p>
      {post.images.length > 0 && (
        <div className="mt-2 grid grid-cols-2 gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URLs */}
          {post.images.map((src, i) => <img key={src} src={src} alt={`${post.authorName} ${i + 1}`} className="aspect-square w-full rounded-lg object-cover outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10" />)}
        </div>
      )}
      <footer className="mt-2 flex flex-wrap items-center gap-2">
        {post.status === "visible" && <TeenComments postId={post.id} />}
        {!post.mine && <TeenReportButton targetType="teen_post" targetId={post.id} />}
      </footer>
    </article>
  );
}
