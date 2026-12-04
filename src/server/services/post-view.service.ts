import "server-only";
import { authorOf, fetchAuthors } from "@/server/db/queries/authors";
import * as q from "@/server/db/queries/posts";
import { MEDIA_PUBLIC_BUCKET, publicUrl } from "@/server/db/storage";
import type { Db } from "@/server/services/viewer.service";
import type { ContentStatus, Post, PostKind } from "@/types/post";

// Turns post rows into the Post shape (spec features M2 GET /api/feed): author with badge,
// image URLs, counters, viewerLiked and the reposted original. An original the viewer can
// no longer see, or that is not visible, becomes "unavailable" (AC-M2-08). Shared by the
// posts, feed and search services. A fixed number of queries per page (no N+1).

export async function toPosts(db: Db, uid: string, rows: q.PostRow[]): Promise<Post[]> {
  if (rows.length === 0) return [];
  const repostIds = [...new Set(rows.map((r) => r.repost_of).filter((id): id is string => !!id))];
  const originals = await q.selectPostsByIds(db, repostIds);
  const all = [...rows, ...originals];
  const [authors, images, liked] = await Promise.all([
    fetchAuthors(db, all.map((r) => r.author_id)),
    q.selectImages(db, [...new Set(all.map((r) => r.id))]),
    q.selectLikedIds(db, uid, "post", [...new Set(all.map((r) => r.id))]),
  ]);
  const build = (row: q.PostRow, repostOf: Post["repostOf"]): Post => ({
    id: row.id,
    author: authorOf(authors, row.author_id),
    businessId: row.business_id,
    kind: row.kind as PostKind,
    body: row.body,
    images: images
      .filter((i) => i.post_id === row.id)
      .map((i) => ({ url: publicUrl(db, MEDIA_PUBLIC_BUCKET, i.path) ?? "", position: i.position })),
    repostOf,
    status: (row.status ?? "visible") as ContentStatus,
    moderationReason: row.moderation_reason ?? null,
    likeCount: row.like_count,
    commentCount: row.comment_count,
    viewerLiked: liked.has(row.id),
    editedAt: row.edited_at,
    createdAt: row.created_at,
  });
  const byId = new Map(originals.map((o) => [o.id, o]));
  return rows.map((row) => {
    if (!row.repost_of) return build(row, null);
    const original = byId.get(row.repost_of);
    return build(row, original && (original.status ?? "visible") === "visible" ? build(original, null) : "unavailable");
  });
}
