import "server-only";
import { authorOf, fetchAuthors } from "@/server/db/queries/authors";
import * as q from "@/server/db/queries/messages";
import { fail, ok } from "@/server/http";
import { verifiedViewer, viewer, type Db } from "@/server/services/viewer.service";
import type { ApiResult } from "@/types/api";
import type { ConversationSummary, OpenConversationError } from "@/types/message";

// Conversations (spec features M2 openConversation, /messages, AC-M2-22, AC-M2-26).
// open_conversation() applies the rules (both verified, 16+, Main, not blocked, under-18
// follow rule). While a block exists the conversation stays listed with blocked = true,
// its messages are hidden and the composer is disabled (orchestrator decision).

const LIST_SIZE = 50;
const ERRORS: Record<OpenConversationError, "FORBIDDEN" | "NOT_VERIFIED" | "AGE_RESTRICTED"> = {
  not_allowed: "FORBIDDEN",
  not_verified: "NOT_VERIFIED",
  blocked: "FORBIDDEN",
  age_rule: "AGE_RESTRICTED",
};

function openError(message: string | undefined): keyof typeof ERRORS {
  const key = (Object.keys(ERRORS) as OpenConversationError[]).find((k) => message?.includes(`open_conversation: ${k}`));
  return key ?? "not_allowed";
}

export async function openConversation(userId: string): Promise<ApiResult<{ conversationId: string }>> {
  const who = await verifiedViewer();
  if (!who.ok) return who;
  const { data, error } = await who.data.db.rpc("open_conversation", { p_other: userId });
  if (error) {
    if (error.code !== "42501") throw new Error("conversations: open failed");
    return fail(ERRORS[openError(error.message)]);
  }
  return data ? ok({ conversationId: data }) : fail("FORBIDDEN");
}

async function blockedWith(db: Db, uid: string, peer: string): Promise<boolean> {
  const { data, error } = await db.rpc("is_blocked_between", { a: uid, b: peer });
  if (error) throw new Error("conversations: block check failed");
  return data === true;
}

export async function listConversations(): Promise<ApiResult<ConversationSummary[]>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { db, uid } = who.data;
  const rows = await q.selectConversations(db, LIST_SIZE);
  const peers = rows.map((r) => (r.user_lo === uid ? r.user_hi : r.user_lo));
  const [authors, unread, blocked] = await Promise.all([
    fetchAuthors(db, peers),
    q.unreadCounts(db, uid, rows.map((r) => r.id)),
    Promise.all(peers.map((p) => blockedWith(db, uid, p))),
  ]);
  return ok(rows.map((r, i) => ({
    id: r.id,
    peer: authorOf(authors, peers[i] ?? ""),
    lastMessageAt: r.last_message_at,
    unread: unread.get(r.id) ?? 0,
    blocked: blocked[i] ?? false,
  })));
}

/** Chat header: the peer, the block state and whether the caller may send now. */
export async function getConversation(id: string): Promise<ApiResult<ConversationSummary & { canSend: boolean }>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { db, uid } = who.data;
  const { data: peer, error } = await db.rpc("conversation_peer", { p_conversation: id });
  if (error) throw new Error("conversations: peer failed");
  if (!peer) return fail("NOT_FOUND");
  const [authors, unread, blocked, canSend] = await Promise.all([
    fetchAuthors(db, [peer]),
    q.unreadCounts(db, uid, [id]),
    blockedWith(db, uid, peer),
    db.rpc("can_send_message", { p_conversation: id }),
  ]);
  if (canSend.error) throw new Error("conversations: can_send failed");
  const base = { id, peer: authorOf(authors, peer), lastMessageAt: null, unread: unread.get(id) ?? 0, blocked };
  return ok({ ...base, canSend: canSend.data === true });
}
