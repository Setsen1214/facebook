"use server";

import { runAction } from "@/server/actions/run-action";
import * as svc from "@/server/services/likes.service";
import { toggleLikeSchema } from "@/server/validators/comments.schema";
import type { ApiResult } from "@/types/api";

// toggleLike adapter (spec features M2, AC-M2-07): { liked, count }.

export async function toggleLike(input: unknown): Promise<ApiResult<{ liked: boolean; count: number }>> {
  return runAction("toggleLike", toggleLikeSchema, input, (data) => svc.toggleLike(data));
}
