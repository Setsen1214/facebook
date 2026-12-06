"use server";

import { runAction } from "@/server/actions/run-action";
import * as links from "@/server/services/parent-links.service";
import { parentRemoveFriend as removeForTeen } from "@/server/services/parent-dashboard.service";
import * as profile from "@/server/services/teen-profile.service";
import * as settings from "@/server/services/teen-settings.service";
import * as s from "@/server/validators/teen.schema";

// Parent link, teen profile and privacy settings adapters (spec features M5 actions,
// AC-M5-05..08, AC-M5-14). Thin: Zod, then the service. The DB decides who may do what.

export async function inviteParent(input: unknown) {
  return runAction("inviteParent", s.inviteParentSchema, input, links.inviteParent);
}

export async function respondParentLink(input: unknown) {
  return runAction("respondParentLink", s.respondParentLinkSchema, input, links.respondParentLink);
}

export async function revokeParentLink(input: unknown) {
  return runAction("revokeParentLink", s.linkIdSchema, input, (d) => links.revokeParentLink(d.linkId));
}

export async function updateTeenProfile(input: unknown) {
  return runAction("updateTeenProfile", s.updateTeenProfileSchema, input, profile.updateTeenProfile);
}

export async function updateTeenSettings(input: unknown) {
  return runAction("updateTeenSettings", s.updateTeenSettingsSchema, input, settings.updateTeenSettings);
}

/** A linked parent removes one of their teen's friends (teenId required). */
export async function parentRemoveFriend(input: unknown) {
  return runAction("parentRemoveFriend", s.removeFriendSchema.required({ teenId: true }), input, (d) => removeForTeen(d.teenId, d.userId));
}
