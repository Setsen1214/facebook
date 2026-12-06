"use server";

import { runAction } from "@/server/actions/run-action";
import * as friends from "@/server/services/teen-friends.service";
import * as groups from "@/server/services/teen-groups.service";
import * as dm from "@/server/services/teen-messages.service";
import * as c from "@/server/validators/teen-content.schema";
import * as s from "@/server/validators/teen.schema";

// Teen friends, groups and DMs adapters (spec features M5 actions, AC-M5-09, AC-M5-11,
// AC-M5-12). Thin: Zod, then the service; RLS and the DB functions decide.

export async function requestFriend(input: unknown) {
  return runAction("requestFriend", s.requestFriendSchema, input, friends.requestFriend);
}

export async function respondFriend(input: unknown) {
  return runAction("respondFriend", s.respondFriendSchema, input, (d) => friends.respondFriend(d.id, d.accept));
}

export async function removeFriend(input: unknown) {
  return runAction("removeFriend", s.removeFriendSchema, input, (d) => friends.removeFriend(d.userId));
}

export async function createTeenGroup(input: unknown) {
  return runAction("createTeenGroup", c.createTeenGroupSchema, input, groups.createTeenGroup);
}

export async function joinTeenGroup(input: unknown) {
  return runAction("joinTeenGroup", c.groupIdSchema, input, (d) => groups.joinTeenGroup(d.groupId));
}

export async function leaveTeenGroup(input: unknown) {
  return runAction("leaveTeenGroup", c.groupIdSchema, input, (d) => groups.leaveTeenGroup(d.groupId));
}

export async function openTeenConversation(input: unknown) {
  return runAction("openTeenConversation", c.otherTeenSchema, input, (d) => dm.openTeenConversation(d.userId));
}

export async function sendTeenMessage(input: unknown) {
  return runAction("sendTeenMessage", c.sendTeenMessageSchema, input, dm.sendTeenMessage);
}
