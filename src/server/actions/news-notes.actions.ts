"use server";

import { runAction } from "@/server/actions/run-action";
import * as svc from "@/server/services/notes.service";
import { addNoteSchema, rateNoteSchema } from "@/server/validators/news.schema";
import type { ApiResult } from "@/types/api";

// Context note adapters (spec features M4 addContextNote, rateNote; AC-M4-06, AC-M4-07).
// Verified users only, rate limited in the service.

export async function addContextNote(input: unknown): Promise<ApiResult<{ id: string }>> {
  return runAction("addContextNote", addNoteSchema, input, (data) => svc.addNote(data));
}

export async function rateNote(input: unknown): Promise<ApiResult<{ helpful: boolean }>> {
  return runAction("rateNote", rateNoteSchema, input, (data) => svc.rateNote(data));
}
