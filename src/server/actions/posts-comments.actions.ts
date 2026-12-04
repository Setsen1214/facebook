"use server";

import { runAction } from "@/server/actions/run-action";
import * as svc from "@/server/services/comments.service";
import { createCommentSchema, deleteCommentSchema } from "@/server/validators/comments.schema";
import type { ApiResult } from "@/types/api";
import type { Comment } from "@/types/comment";

// Comment adapters (spec features M2, AC-M2-06, AC-M1-29, AC-M2-27). The service checks
// is_verified, the one-reply-level rule and the 60/hour limit.

export async function createComment(input: unknown): Promise<ApiResult<Comment>> {
  return runAction("createComment", createCommentSchema, input, (data) => svc.createComment(data));
}

export async function deleteComment(input: unknown): Promise<ApiResult<{ id: string }>> {
  return runAction("deleteComment", deleteCommentSchema, input, (data) => svc.deleteComment(data.id));
}
