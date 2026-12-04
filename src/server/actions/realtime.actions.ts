"use server";

import * as svc from "@/server/services/realtime.service";
import type { ApiResult } from "@/types/api";

// realtimeAuth adapter: the caller's own JWT for lib/realtime subscriptions (RLS applies).

export async function realtimeAuth(): Promise<ApiResult<svc.RealtimeAuth>> {
  return svc.realtimeAuth();
}
