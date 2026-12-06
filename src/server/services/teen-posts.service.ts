import "server-only";
import { toPage, type Cursor } from "@/lib/cursor";
import * as q from "@/server/db/queries/teen-content";
import { signedUrls, TEEN_MEDIA_BUCKET } from "@/server/db/storage";
import { fail, ok } from "@/server/http";
import { teenViewer } from "@/server/services/teen-viewer.service";
import type { Db } from "@/server/services/viewer.service";
import { teenDbFail } from "@/server/teen-errors";
import type { CreateTeenCommentInput, CreateTeenPostInput } from "@/server/validators/teen-content.schema";
import type { ApiResult } from "@/types/api";
import type { Page } from "@/types/post";
import type { TeenComment, TeenPost, TeenPostKind } from "@/types/teen";

// Teen posts and comments (spec data 7, AC-M5-04, AC-M5-12, AC-M5-21). Only approved teens
// write (RLS); text posts are visible at once, posts with images start pending until staff
// approve. The feed shows what RLS allows: friends' and shared groups' visible posts and
// the caller's own pending ones. Image URLs are signed for 10 minutes.

const SIGNED_SEC = 600;
type FeedInput = { cursor: Cursor | null; limit: number; groupId?: string };

async function toPosts(db: Db, uid: string, rows: q.TeenPostRow[]): Promise<TeenPost[]> {
  const names = await q.namesOf(db, rows.map((r) => r.author_id));
  const images = await q.imagesOf(db, rows.filter((r) => r.has_images).map((r) => r.id));
  const urls = images.length ? await signedUrls(db, TEEN_MEDIA_BUCKET, images.map((i) => i.path), SIGNED_SEC) : [];
  return rows.map((r) => ({
    id: r.id,
    authorId: r.author_id,
    authorName: names.get(r.author_id) ?? "",
    groupId: r.group_id,
    kind: r.kind as TeenPostKind,
    body: r.body,
    status: r.status as TeenPost["status"],
    images: images.flatMap((img, i) => (img.post_id === r.id && urls?.[i] ? [urls[i]] : [])),
    createdAt: r.created_at,
    mine: r.author_id === uid,
    ...(r.is_demo ? { isDemo: true } : {}),
  }));
}

export async function listTeenFeed(input: FeedInput): Promise<ApiResult<Page<TeenPost>>> {
  const who = await teenViewer();
  if (!who.ok) return who;
  const rows = await q.postsPage(who.data.db, input.cursor, input.limit + 1, input.groupId);
  const page = toPage(rows, input.limit, (r) => ({ ts: r.created_at, id: r.id }));
  return ok({ items: await toPosts(who.data.db, who.data.uid, page.items), nextCursor: page.nextCursor });
}

export async function createTeenPost(input: CreateTeenPostInput): Promise<ApiResult<TeenPost>> {
  const who = await teenViewer("teen_post");
  if (!who.ok) return who;
  const { db, uid } = who.data;
  if (input.imagePaths.some((p) => !p.startsWith(`${uid}/`))) return fail("FORBIDDEN");
  const fields = { author_id: uid, group_id: input.groupId ?? null, kind: input.kind, body: input.body, has_images: input.imagePaths.length > 0 };
  const { data, error } = await q.insertPost(db, fields);
  if (error || !data) return teenDbFail(error);
  const images = await q.insertImages(db, data.id, input.imagePaths);
  if (images.error) {
    await db.from("teen_posts").delete().eq("id", data.id);
    return teenDbFail(images.error);
  }
  const [post] = await toPosts(db, uid, [data as q.TeenPostRow]);
  return post ? ok(post) : fail("INTERNAL");
}

export async function listTeenComments(postId: string): Promise<ApiResult<TeenComment[]>> {
  const who = await teenViewer();
  if (!who.ok) return who;
  const rows = await q.commentsOf(who.data.db, postId, 100);
  const names = await q.namesOf(who.data.db, rows.map((r) => r.author_id));
  return ok(rows.map((r) => ({ id: r.id, postId: r.post_id, authorId: r.author_id, authorName: names.get(r.author_id) ?? "", body: r.body, createdAt: r.created_at })));
}

export async function createTeenComment(input: CreateTeenCommentInput): Promise<ApiResult<{ id: string }>> {
  const who = await teenViewer("teen_comment");
  if (!who.ok) return who;
  const { data, error } = await q.insertComment(who.data.db, { post_id: input.postId, author_id: who.data.uid, body: input.body });
  return error || !data ? teenDbFail(error) : ok({ id: data.id });
}
