import "server-only";
import { toPage, type Cursor } from "@/lib/cursor";
import { feedCopy as m } from "@/lib/i18n/mn/feed";
import { authorOf, fetchAuthors } from "@/server/db/queries/authors";
import * as q from "@/server/db/queries/comments";
import { selectLikedIds } from "@/server/db/queries/posts";
import { fail, ok } from "@/server/http";
import { limited, verifiedViewer, viewer, type Db } from "@/server/services/viewer.service";
import type { CreateCommentInput } from "@/server/validators/comments.schema";
import type { ApiResult } from "@/types/api";
import type { Comment, CommentThread } from "@/types/comment";
import type { ContentStatus, Page } from "@/types/post";

// Comments (spec features M2 createComment, GET /api/comments, AC-M2-06, AC-M1-29).
// One reply level: a reply to a reply is VALIDATION here and the DB trigger rejects it too.
// Verified users only, 60/hour. Top-level pages carry the first 3 replies of each comment.

const FIRST_REPLIES = 3;
const replyRejected = () => fail("VALIDATION", { fields: { parentId: m.replyNotAllowed } });

async function toComments(db: Db, uid: string, rows: q.CommentRow[]): Promise<Comment[]> {
  const ids = rows.map((r) => r.id);
  const [authors, liked] = await Promise.all([fetchAuthors(db, rows.map((r) => r.author_id)), selectLikedIds(db, uid, "comment", ids)]);
  return rows.map((r) => ({
    id: r.id,
    postId: r.post_id,
    parentId: r.parent_id,
    author: authorOf(authors, r.author_id),
    body: r.body,
    status: r.status as ContentStatus,
    moderationReason: r.moderation_reason ?? null,
    likeCount: r.like_count,
    viewerLiked: liked.has(r.id),
    createdAt: r.created_at,
  }));
}

const cursorOf = (c: Comment): Cursor => ({ ts: c.createdAt, id: c.id });

export async function createComment(input: CreateCommentInput): Promise<ApiResult<Comment>> {
  const who = await verifiedViewer();
  if (!who.ok) return who;
  const { db, uid } = who.data;
  if (input.parentId) {
    const parent = await q.selectComment(db, input.parentId);
    if (!parent || parent.parent_id !== null || parent.post_id !== input.postId) return replyRejected();
  }
  const limit = await limited(who.data, "comment");
  if (!limit.ok) return limit;
  const { row, code } = await q.insertComment(db, { post_id: input.postId, parent_id: input.parentId ?? null, body: input.body });
  if (code === "23514") return replyRejected();
  if (code || !row) return fail(code === "42501" ? "FORBIDDEN" : "INTERNAL");
  const [comment] = await toComments(db, uid, [row]);
  return comment ? ok(comment) : fail("INTERNAL");
}

export async function deleteComment(id: string): Promise<ApiResult<{ id: string }>> {
  const who = await viewer();
  if (!who.ok) return who;
  return (await q.deleteComment(who.data.db, id)) ? ok({ id }) : fail("NOT_FOUND");
}

type ListInput = { postId: string; parentId?: string; cursor: Cursor | null; limit: number };

/** Replies of one comment when parentId is given; else top-level threads with first replies. */
export async function listComments(input: ListInput): Promise<ApiResult<Page<CommentThread>>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { db, uid } = who.data;
  const where = { postId: input.postId, parentId: input.parentId ?? null };
  const rows = await q.selectPage(db, where, input.cursor, input.limit + 1);
  const page = toPage(await toComments(db, uid, rows), input.limit, cursorOf);
  if (input.parentId) return ok({ ...page, items: page.items.map((c) => ({ ...c, replies: [], hasMoreReplies: false })) });
  const replyRows = await Promise.all(
    page.items.map((c) => q.selectPage(db, { postId: input.postId, parentId: c.id }, null, FIRST_REPLIES + 1)),
  );
  const replies = await toComments(db, uid, replyRows.flatMap((r) => r.slice(0, FIRST_REPLIES)));
  const items = page.items.map((c, i) => ({
    ...c,
    replies: replies.filter((r) => r.parentId === c.id),
    hasMoreReplies: (replyRows[i]?.length ?? 0) > FIRST_REPLIES,
  }));
  return ok({ items, nextCursor: page.nextCursor });
}
