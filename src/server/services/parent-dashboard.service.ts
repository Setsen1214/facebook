import "server-only";
import { selectLinks } from "@/server/db/queries/teen-links";
import { ok } from "@/server/http";
import { removeFriend } from "@/server/services/teen-friends.service";
import { toSettings } from "@/server/services/teen-settings.service";
import { viewer } from "@/server/services/viewer.service";
import { teenDbFail } from "@/server/teen-errors";
import type { ApiResult } from "@/types/api";
import type { ParentLink, ParentOverview, TeenFriend } from "@/types/teen";

// Parent dashboard (spec features M5, AC-M5-14, AC-M5-15, orchestrator rule "parent scope").
// A linked parent sees, per teen, only what parent_overview returns: display name, friends,
// groups and privacy settings. There is deliberately no message, conversation or post
// access here: messages are private (no RLS select for parents either).

type Raw = {
  teen_id: string; display_name: string; approved: boolean;
  friends: { user_id: string; display_name: string }[];
  groups: ParentOverview["groups"];
  settings: { friend_requests_allowed: boolean; group_join_allowed: boolean; dm_allowed: boolean } | null;
};

const toOverview = (r: Raw): ParentOverview => ({
  teenId: r.teen_id,
  displayName: r.display_name,
  approved: r.approved,
  friends: (r.friends ?? []).map((f): TeenFriend => ({ userId: f.user_id, displayName: f.display_name })),
  groups: r.groups ?? [],
  settings: toSettings(r.settings ?? { friend_requests_allowed: false, group_join_allowed: false, dm_allowed: false }),
});

export type ParentDashboard = { teens: (ParentOverview & { linkId: string })[]; links: ParentLink[] };

export async function parentDashboard(): Promise<ApiResult<ParentDashboard>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { db, uid } = who.data;
  const links = await selectLinks(db, "parent_id", uid);
  const teens: ParentDashboard["teens"] = [];
  for (const link of links.filter((l) => l.status === "approved")) {
    const { data, error } = await db.rpc("parent_overview", { p_teen: link.teenId });
    if (error) return teenDbFail(error);
    if (data) teens.push({ ...toOverview(data as unknown as Raw), linkId: link.id });
  }
  return ok({ teens, links });
}

/** The parent removes one of their teen's friends (teen_remove_friend checks the link). */
export function parentRemoveFriend(teenId: string, friendId: string) {
  return removeFriend(friendId, teenId);
}
