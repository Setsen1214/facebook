"use server";

import { runAction } from "@/server/actions/run-action";
import * as svc from "@/server/services/invites.service";
import { createInviteSchema } from "@/server/validators/invites.schema";
import type { ApiResult } from "@/types/api";

// create_invite adapter (spec features M6, AC-M6-01).

export async function createInvite(input: unknown): Promise<ApiResult<{ code: string; url: string }>> {
  return runAction("createInvite", createInviteSchema, input ?? {}, () => svc.createInvite());
}
