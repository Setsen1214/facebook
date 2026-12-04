"use server";

import { runAction } from "@/server/actions/run-action";
import * as blocks from "@/server/services/blocks.service";
import * as follows from "@/server/services/follows.service";
import { userTargetSchema } from "@/server/validators/social.schema";
import type { ApiResult } from "@/types/api";
import type { Empty } from "@/types/auth";

// follow, unfollow, block, unblock, mute, unmute adapters (spec features M2,
// AC-M2-14..16). Input { userId }; output {}.

type Run = (userId: string) => Promise<ApiResult<Empty>>;
const target = (name: string, run: Run, input: unknown) => runAction(name, userTargetSchema, input, (d) => run(d.userId));

export async function follow(input: unknown) {
  return target("follow", follows.follow, input);
}

export async function unfollow(input: unknown) {
  return target("unfollow", follows.unfollow, input);
}

export async function block(input: unknown) {
  return target("block", blocks.block, input);
}

export async function unblock(input: unknown) {
  return target("unblock", blocks.unblock, input);
}

export async function mute(input: unknown) {
  return target("mute", blocks.mute, input);
}

export async function unmute(input: unknown) {
  return target("unmute", blocks.unmute, input);
}
