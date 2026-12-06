"use server";

import { runAction } from "@/server/actions/run-action";
import { decideTeenContent as decide } from "@/server/services/admin-teen.service";
import * as posts from "@/server/services/teen-posts.service";
import * as c from "@/server/validators/teen-content.schema";

// Teen posts, comments and staff decisions (spec features M5 actions, AC-M5-04, AC-M5-12).
// Before an approved parent link every teen write is refused by RLS (FORBIDDEN).

export async function createTeenPost(input: unknown) {
  return runAction("createTeenPost", c.createTeenPostSchema, input, posts.createTeenPost);
}

export async function createTeenComment(input: unknown) {
  return runAction("createTeenComment", c.createTeenCommentSchema, input, posts.createTeenComment);
}

/** Staff only (requireStaff in the service): approve, reject or hide with a reason. */
export async function decideTeenContent(input: unknown) {
  return runAction("decideTeenContent", c.decideTeenContentSchema, input, decide);
}

/** Read: visible comments of a teen post the caller may see (RLS). */
export async function listTeenComments(input: unknown) {
  return runAction("listTeenComments", c.postIdSchema, input, (d) => posts.listTeenComments(d.postId));
}
