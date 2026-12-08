import { z } from "zod";
import { feedCopy as m } from "@/lib/i18n/copy/feed";
import { idField } from "./posts.schema";

// Comment and like inputs (spec features M2 createComment/toggleLike, AC-M2-06, AC-M2-07).

export const COMMENT_BODY_MAX = 1000;

export const createCommentSchema = z.object({
  postId: idField,
  parentId: idField.optional(),
  body: z
    .string({ error: () => m.commentRequired })
    .trim()
    .min(1, { error: () => m.commentRequired })
    .max(COMMENT_BODY_MAX, { error: () => m.commentTooLong }),
});

export const deleteCommentSchema = z.object({ id: idField });

export const toggleLikeSchema = z.object({
  targetType: z.enum(["post", "comment"], { error: () => m.idInvalid }),
  targetId: idField,
});

/** GET /api/comments: top-level comments of a post, or replies of one comment. */
export const commentsQuerySchema = z.object({ postId: idField, parentId: idField.optional() });

export type CreateCommentInput = z.infer<typeof createCommentSchema>;
export type ToggleLikeInput = z.infer<typeof toggleLikeSchema>;
