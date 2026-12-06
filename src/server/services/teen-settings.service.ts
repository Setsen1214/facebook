import "server-only";
import { fail, ok } from "@/server/http";
import { viewer } from "@/server/services/viewer.service";
import { teenDbFail } from "@/server/teen-errors";
import type { UpdateTeenSettingsInput } from "@/server/validators/teen.schema";
import type { ApiResult } from "@/types/api";
import type { TeenSettings } from "@/types/teen";

// Teen privacy settings (spec data 7 teen_settings, AC-M5-14). A linked parent may change
// every setting; the teen may only tighten (turn a setting off). update_teen_settings
// enforces both (errors only_tighten, not_allowed); null keeps the current value.

type Row = { friend_requests_allowed: boolean; group_join_allowed: boolean; dm_allowed: boolean };

export const toSettings = (r: Row): TeenSettings => ({
  friendRequestsAllowed: r.friend_requests_allowed,
  groupJoinAllowed: r.group_join_allowed,
  dmAllowed: r.dm_allowed,
});

/** Settings of `teenId` (the teen's own or, for a linked parent, their teen's). */
export async function teenSettings(teenId?: string): Promise<ApiResult<TeenSettings>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { data, error } = await who.data.db.from("teen_settings")
    .select("friend_requests_allowed, group_join_allowed, dm_allowed").eq("teen_id", teenId ?? who.data.uid).maybeSingle();
  if (error) throw new Error("teen-settings: select failed");
  return data ? ok(toSettings(data)) : fail("NOT_FOUND");
}

export async function updateTeenSettings(input: UpdateTeenSettingsInput): Promise<ApiResult<TeenSettings>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { data, error } = await who.data.db.rpc("update_teen_settings", {
    p_teen: input.teenId,
    p_friend_requests: input.friendRequestsAllowed,
    p_group_join: input.groupJoinAllowed,
    p_dm: input.dmAllowed,
  });
  if (error || !data) return teenDbFail(error);
  return ok(toSettings(data as Row));
}
