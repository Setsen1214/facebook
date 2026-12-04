"use server";

import { runAction } from "@/server/actions/run-action";
import * as svc from "@/server/services/posts.service";
import { createPostSchema, deletePostSchema, editPostSchema } from "@/server/validators/posts.schema";
import type { ApiResult } from "@/types/api";
import type { Post } from "@/types/post";

// Post adapters (spec features M2, AC-M2-04, AC-M2-05, AC-M2-08, AC-M1-29, AC-M2-27).
// The service checks is_verified (NOT_VERIFIED) and the 20/hour limit (RATE_LIMITED).

export async function createPost(input: unknown): Promise<ApiResult<Post>> {
  return runAction("createPost", createPostSchema, input, (data) => svc.createPost(data));
}

export async function editPost(input: unknown): Promise<ApiResult<Post>> {
  return runAction("editPost", editPostSchema, input, (data) => svc.editPost(data));
}

export async function deletePost(input: unknown): Promise<ApiResult<Post>> {
  return runAction("deletePost", deletePostSchema, input, (data) => svc.deletePost(data.id));
}
