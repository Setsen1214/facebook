import Link from "next/link";
import { VerifiedBadge } from "@/components/ui/VerifiedBadge";
import { feedCopy } from "@/lib/i18n/copy/feed";
import type { Post } from "@/types/post";
import { PostBody } from "./PostBody";
import { PostImages } from "./PostImages";

// The original inside a repost (AC-M2-08); "unavailable" once it was hidden or removed.
export function RepostedPost({ original }: { original: Post | "unavailable" }) {
  if (original === "unavailable") {
    return <p className="mt-3 rounded-2xl border border-line bg-canvas p-3 text-fg-muted">{feedCopy.unavailable}</p>;
  }
  return (
    <div className="mt-3 rounded-2xl border border-line p-3">
      <p className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-fg">
        <Link href={`/u/${original.author.handle}`} className="hover:underline">{original.author.displayName}</Link>
        {original.author.verified && <VerifiedBadge compact />}
      </p>
      <PostBody text={original.body} />
      <PostImages images={original.images} compact />
    </div>
  );
}
