import "server-only";
import { fail, ok } from "@/server/http";
import { viewer } from "@/server/services/viewer.service";
import type { ApiResult } from "@/types/api";

// Conversation read access (AC-M2-24, AC-M5-15). RLS shows a conversation only to its two
// participants, so anyone else (a teen's parent, staff, other users) gets FORBIDDEN here
// instead of an empty page. Request-scoped client only.

export async function conversationAccess(conversationId: string): Promise<ApiResult<Record<string, never>>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { data, error } = await who.data.db.from("conversations").select("id").eq("id", conversationId).maybeSingle();
  if (error) throw new Error("conversation-access: select failed");
  return data ? ok({}) : fail("FORBIDDEN");
}
