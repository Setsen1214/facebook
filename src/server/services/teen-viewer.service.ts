import "server-only";
import { fail } from "@/server/http";
import { isFeatureOn } from "@/server/services/flags.service";
import { limited, viewer, type Viewer } from "@/server/services/viewer.service";
import type { LimitScope } from "@/server/services/rate-limit.service";
import type { ApiResult } from "@/types/api";

// The signed-in teen-space caller (spec features M5). NOT_FOUND when the flag is off or
// the caller is a Main account, so teen endpoints look absent to everyone else. RLS still
// decides every row; this only gives clean errors and counts the rate limit.

export async function teenViewer(scope?: LimitScope): Promise<ApiResult<Viewer>> {
  const who = await viewer();
  if (!who.ok) return who;
  if (!(await isFeatureOn("teen_space", who.data.db))) return fail("NOT_FOUND");
  const { data, error } = await who.data.db.rpc("my_space");
  if (error) throw new Error("teen-viewer: my_space failed");
  if (data !== "teen") return fail("NOT_FOUND");
  return scope ? limited(who.data, scope) : who;
}
