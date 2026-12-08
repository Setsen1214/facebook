import "server-only";
import { profileCopy as m } from "@/lib/i18n/copy/profile";
import { fail, ok } from "@/server/http";
import { viewer } from "@/server/services/viewer.service";
import type { ApiResult } from "@/types/api";
import type { Empty } from "@/types/auth";

// follow / unfollow (spec features M2, AC-M2-14). Self-follow is VALIDATION; a target the
// caller may not see (teen space, blocked, banned, inactive) is refused by RLS: FORBIDDEN.
// Following twice is a no-op.

export async function follow(userId: string): Promise<ApiResult<Empty>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { db, uid } = who.data;
  if (userId === uid) return fail("VALIDATION", { fields: { userId: m.selfNotAllowed } });
  const { error } = await db.from("follows").insert({ follower_id: uid, followee_id: userId });
  if (!error || error.code === "23505") return ok({});
  if (error.code === "23503") return fail("NOT_FOUND");
  return fail(error.code === "42501" ? "FORBIDDEN" : "INTERNAL");
}

export async function unfollow(userId: string): Promise<ApiResult<Empty>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { error } = await who.data.db.from("follows").delete().eq("follower_id", who.data.uid).eq("followee_id", userId);
  return error ? fail("INTERNAL") : ok({});
}
