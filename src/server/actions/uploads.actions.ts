"use server";

import { runAction } from "@/server/actions/run-action";
import * as svc from "@/server/services/uploads.service";
import { uploadSchema } from "@/server/validators/uploads.schema";
import type { ApiResult } from "@/types/api";

// uploadImage adapter (spec features M2). FormData { kind, file, conversationId? }.
// Size, type and magic bytes are checked by the schema on the server; bytes are never logged.

export async function uploadImage(input: unknown): Promise<ApiResult<{ path: string }>> {
  return runAction("uploadImage", uploadSchema, input, (data) => svc.uploadImage(data));
}
