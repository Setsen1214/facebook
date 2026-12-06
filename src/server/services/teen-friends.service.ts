import "server-only";
import { ok } from "@/server/http";
import { limited, viewer, type Db } from "@/server/services/viewer.service";
import { teenDbFail } from "@/server/teen-errors";
import type { RequestFriendInput } from "@/server/validators/teen.schema";
import type { ApiResult } from "@/types/api";
import type { TeenFriend, TeenFriendRequest } from "@/types/teen";

// Teen friends (spec data 7 teen_friendships, AC-M5-09, AC-M5-10). A teen finds another
// teen only by the exact handle code or inside a shared active group (teen_request_friend
// checks both, plus approval, blocks and the target's friend_requests_allowed). Requests
// are rate limited. Main accounts are refused by the DB (not_allowed).

type Ok = Record<string, never>;

export async function requestFriend(input: RequestFriendInput): Promise<ApiResult<{ id: string }>> {
  const who = await viewer();
  if (!who.ok) return who;
  const limit = await limited(who.data, "teen_friend_request");
  if (!limit.ok) return limit;
  const args = "handleCode" in input ? { p_handle_code: input.handleCode } : { p_user: input.userId };
  const { data, error } = await who.data.db.rpc("teen_request_friend", args);
  return error ? teenDbFail(error) : ok({ id: String(data) });
}

export async function respondFriend(id: string, accept: boolean): Promise<ApiResult<Ok>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { error } = await who.data.db.rpc("teen_respond_friend", { p_id: id, p_accept: accept });
  return error ? teenDbFail(error) : ok({});
}

/** The teen removes a friend, or a linked parent removes one for `teenId`. */
export async function removeFriend(userId: string, teenId?: string): Promise<ApiResult<Ok>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { error } = await who.data.db.rpc("teen_remove_friend", teenId ? { p_other: userId, p_teen: teenId } : { p_other: userId });
  return error ? teenDbFail(error) : ok({});
}

type FriendRow = { id: string; user_lo: string; user_hi: string; requested_by: string; status: string };

async function names(db: Db, ids: string[]): Promise<Map<string, string>> {
  if (ids.length === 0) return new Map();
  const { data, error } = await db.from("teen_profiles").select("user_id, display_name").in("user_id", ids);
  if (error) throw new Error("teen-friends: names failed");
  return new Map((data ?? []).map((r) => [r.user_id, r.display_name]));
}

/** Accepted friends and pending requests of the caller (profiles visible through RLS). */
export async function myFriends(): Promise<ApiResult<{ friends: TeenFriend[]; requests: TeenFriendRequest[] }>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { db, uid } = who.data;
  const { data, error } = await db.from("teen_friendships").select("id, user_lo, user_hi, requested_by, status")
    .or(`user_lo.eq.${uid},user_hi.eq.${uid}`).in("status", ["accepted", "pending"]).limit(500);
  if (error) throw new Error("teen-friends: select failed");
  const rows = (data ?? []) as FriendRow[];
  const other = (r: FriendRow) => (r.user_lo === uid ? r.user_hi : r.user_lo);
  const byId = await names(db, rows.map(other));
  const friends = rows.filter((r) => r.status === "accepted").map((r) => ({ userId: other(r), displayName: byId.get(other(r)) ?? "" }));
  const requests = rows.filter((r) => r.status === "pending")
    .map((r) => ({ id: r.id, userId: other(r), displayName: byId.get(other(r)) ?? "", incoming: r.requested_by !== uid }));
  return ok({ friends, requests });
}
