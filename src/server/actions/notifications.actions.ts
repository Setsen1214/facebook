"use server";

import { runAction } from "@/server/actions/run-action";
import * as svc from "@/server/services/notifications.service";
import { markNotificationsReadSchema } from "@/server/validators/messages.schema";
import type { ApiResult } from "@/types/api";

// markNotificationsRead adapter (spec features M2, AC-M2-17). No ids marks all unread.

export async function markNotificationsRead(input: unknown): Promise<ApiResult<{ updated: number }>> {
  return runAction("markNotificationsRead", markNotificationsReadSchema, input, (data) => svc.markNotificationsRead(data.ids));
}
