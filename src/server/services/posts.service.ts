import "server-only";
import { feedCopy as m } from "@/lib/i18n/mn/feed";
import * as q from "@/server/db/queries/posts";
import { fail, ok } from "@/server/http";
import { toPosts } from "@/server/services/post-view.service";
import { limited, verifiedViewer, viewer, type Viewer } from "@/server/services/viewer.service";
import type { CreatePostInput, EditPostInput } from "@/server/validators/posts.schema";
import type { ApiResult } from "@/types/api";
import type { Post } from "@/types/post";

// Posts (spec features M2 createPost/editPost/deletePost, AC-M2-04, AC-M2-05, AC-M2-08,
// AC-M1-29). Create and edit need a verified user (NOT_VERIFIED); create counts against
// the 20/hour limit after the cheap checks. Images must be the caller's own media-public
// posts/<uid>/ objects. Edit only within 15 minutes (DB guard); delete is soft (removed).

async function one(v: Viewer, row: q.PostRow): Promise<ApiResult<Post>> {
  const [post] = await toPosts(v.db, v.uid, [row]);
  return post ? ok(post) : fail("INTERNAL");
}

const repostRejected = () => fail("VALIDATION", { fields: { repostOf: m.unavailable } });

export async function createPost(input: CreatePostInput): Promise<ApiResult<Post>> {
  const who = await verifiedViewer();
  if (!who.ok) return who;
  const { db, uid } = who.data;
  if (input.imagePaths.some((p) => !p.startsWith(`posts/${uid}/`))) {
    return fail("VALIDATION", { fields: { imagePaths: m.imageInvalid } });
  }
  if (input.repostOf && !(await q.canRepost(db, input.repostOf))) return repostRejected();
  if (input.businessId && !(await q.ownsBusiness(db, input.businessId))) return fail("FORBIDDEN");
  const limit = await limited(who.data, "post");
  if (!limit.ok) return limit;
  const { row, code } = await q.insertPost(db, {
    body: input.body,
    kind: input.kind,
    business_id: input.businessId ?? null,
    repost_of: input.repostOf ?? null,
  });
  if (code === "23514") return repostRejected();
  if (code || !row) return fail(code === "42501" ? "FORBIDDEN" : "INTERNAL");
  if (!(await q.insertImages(db, row.id, input.imagePaths))) {
    await q.updateOwnPost(db, uid, row.id, { status: "removed" });
    return fail("INTERNAL");
  }
  return one(who.data, row);
}

export async function editPost(input: EditPostInput): Promise<ApiResult<Post>> {
  const who = await verifiedViewer();
  if (!who.ok) return who;
  const { row, code } = await q.updateOwnPost(who.data.db, who.data.uid, input.id, { body: input.body });
  if (code === "42501") return fail("FORBIDDEN", { fields: { body: m.editWindowClosed } });
  if (code) return fail("INTERNAL");
  return row ? one(who.data, row) : fail("NOT_FOUND");
}

/** Soft delete by the author; staff hide or remove through moderation instead. */
export async function deletePost(id: string): Promise<ApiResult<Post>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { row, code } = await q.updateOwnPost(who.data.db, who.data.uid, id, { status: "removed" });
  if (code) return fail(code === "42501" ? "FORBIDDEN" : "INTERNAL");
  return row ? one(who.data, row) : fail("NOT_FOUND");
}
