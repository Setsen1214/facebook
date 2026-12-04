"use server";

import { runAction } from "@/server/actions/run-action";
import * as svc from "@/server/services/profiles.service";
import { updateProfileSchema } from "@/server/validators/profile.schema";
import type { ApiResult } from "@/types/api";
import type { Profile } from "@/types/profile";

// updateProfile adapter (spec features M2, AC-M2-01). Owner only (RLS); handle immutable.

export async function updateProfile(input: unknown): Promise<ApiResult<Profile>> {
  return runAction("updateProfile", updateProfileSchema, input, (data) => svc.updateProfile(data));
}
