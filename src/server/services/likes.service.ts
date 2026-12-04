import "server-only";
import { fail, ok } from "@/server/http";
import { verifiedViewer } from "@/server/services/viewer.service";
import type { ToggleLikeInput } from "@/server/validators/comments.schema";
import type { ApiResult } from "@/types/api";

// toggleLike (spec features M2, AC-M2-07). One row per user and target (primary key), so a
// double submit never creates two rows; the count is read back from the trigger-kept
// counter, which always equals the row count. Verified users only (likes RLS agrees).

type LikeState = { liked: boolean; count: number };

export async function toggleLike(input: ToggleLikeInput): Promise<ApiResult<LikeState>> {
  const who = await verifiedViewer();
  if (!who.ok) return who;
  const { db, uid } = who.data;
  const key = { user_id: uid, target_type: input.targetType, target_id: input.targetId };
  const removed = await db.from("likes").delete().match(key).select("target_id");
  if (removed.error) throw new Error("likes: delete failed");
  const liked = (removed.data ?? []).length === 0;
  if (liked) {
    const added = await db.from("likes").upsert(key, { onConflict: "user_id,target_type,target_id", ignoreDuplicates: true });
    if (added.error) return fail(added.error.code === "42501" ? "NOT_FOUND" : "INTERNAL");
  }
  const table = input.targetType === "post" ? "posts" : "comments";
  const { data, error } = await db.from(table).select("like_count").eq("id", input.targetId).maybeSingle();
  if (error) throw new Error("likes: count select failed");
  if (!data) return fail("NOT_FOUND");
  return ok({ liked, count: data.like_count });
}
