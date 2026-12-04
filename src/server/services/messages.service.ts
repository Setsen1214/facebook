import "server-only";
import { toPage, type Cursor } from "@/lib/cursor";
import * as q from "@/server/db/queries/messages";
import { fail, ok } from "@/server/http";
import { verifiedViewer, viewer } from "@/server/services/viewer.service";
import type { SendMessageInput } from "@/server/validators/messages.schema";
import type { ApiResult } from "@/types/api";
import type { Message } from "@/types/message";
import type { Page } from "@/types/post";

// Messages (spec features M2 sendMessage, markRead, GET /api/messages, AC-M2-22..26).
// Sending needs a verified user and counts against 30/minute; RLS (can_send_message)
// refuses non-participants, blocked pairs, teens and unverified users: FORBIDDEN.
// Lists are newest first; a block hides every message from both sides.

const cursorOf = (m: Message): Cursor => ({ ts: m.createdAt, id: m.id });

export async function sendMessage(input: SendMessageInput): Promise<ApiResult<Message>> {
  const who = await verifiedViewer("message");
  if (!who.ok) return who;
  const { db } = who.data;
  const { row, code } = await q.insertMessage(db, {
    conversation_id: input.conversationId,
    body: input.body ?? null,
    image_path: input.imagePath ?? null,
  });
  if (code || !row) return fail(code === "42501" ? "FORBIDDEN" : "INTERNAL");
  const [message] = await q.toMessages(db, [row]);
  return message ? ok(message) : fail("INTERNAL");
}

type ListInput = { conversationId: string; cursor: Cursor | null; limit: number };

export async function listMessages(input: ListInput): Promise<ApiResult<Page<Message>>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { db } = who.data;
  const rows = await q.selectPage(db, input.conversationId, input.cursor, input.limit + 1);
  return ok(toPage(await q.toMessages(db, rows), input.limit, cursorOf));
}

/** The recipient opens the chat: the peer's unread messages get read_at (seen mark). */
export async function markRead(conversationId: string): Promise<ApiResult<{ updated: number }>> {
  const who = await viewer();
  if (!who.ok) return who;
  return ok({ updated: await q.markRead(who.data.db, who.data.uid, conversationId) });
}
