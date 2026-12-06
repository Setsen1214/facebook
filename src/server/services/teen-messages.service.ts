import "server-only";
import * as q from "@/server/db/queries/messages";
import { namesOf } from "@/server/db/queries/teen-content";
import { fail, ok } from "@/server/http";
import { teenViewer } from "@/server/services/teen-viewer.service";
import { teenDbFail } from "@/server/teen-errors";
import type { SendTeenMessageInput } from "@/server/validators/teen-content.schema";
import type { ApiResult } from "@/types/api";
import type { Message } from "@/types/message";

// Teen DMs (spec data 7, AC-M5-10, AC-M5-11). Conversations of kind 'teen' exist only
// between accepted friends who are both approved, with dm_allowed on both sides
// (open_teen_conversation, can_send_message). Text only: images in teen DMs would skip
// pre-moderation. Parents and adults have no access (RLS); messages are rate limited.
// Reading pages goes through GET /api/messages (participants only).

export type TeenConversation = { id: string; peerId: string; peerName: string; lastMessageAt: string | null };

export async function openTeenConversation(userId: string): Promise<ApiResult<{ conversationId: string }>> {
  const who = await teenViewer();
  if (!who.ok) return who;
  const { data, error } = await who.data.db.rpc("open_teen_conversation", { p_other: userId });
  if (error) return teenDbFail(error);
  return data ? ok({ conversationId: String(data) }) : fail("FORBIDDEN");
}

export async function sendTeenMessage(input: SendTeenMessageInput): Promise<ApiResult<Message>> {
  const who = await teenViewer("teen_message");
  if (!who.ok) return who;
  const { row, code } = await q.insertMessage(who.data.db, { conversation_id: input.conversationId, body: input.body, image_path: null });
  if (code || !row) return fail(code === "42501" ? "FORBIDDEN" : "INTERNAL");
  const [message] = await q.toMessages(who.data.db, [row]);
  return message ? ok(message) : fail("INTERNAL");
}

export async function listTeenConversations(): Promise<ApiResult<TeenConversation[]>> {
  const who = await teenViewer();
  if (!who.ok) return who;
  const { db, uid } = who.data;
  const { data, error } = await db.from("conversations").select("id, user_lo, user_hi, last_message_at").eq("kind", "teen")
    .order("last_message_at", { ascending: false, nullsFirst: false }).limit(50);
  if (error) throw new Error("teen-messages: conversations failed");
  const rows = data ?? [];
  const peer = (r: { user_lo: string; user_hi: string }) => (r.user_lo === uid ? r.user_hi : r.user_lo);
  const names = await namesOf(db, rows.map(peer));
  return ok(rows.map((r) => ({ id: r.id, peerId: peer(r), peerName: names.get(peer(r)) ?? "", lastMessageAt: r.last_message_at })));
}
