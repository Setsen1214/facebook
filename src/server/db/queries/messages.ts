import type { SupabaseClient } from "@supabase/supabase-js";
import type { Cursor } from "@/lib/cursor";
import { DM_MEDIA_BUCKET, signedUrls } from "@/server/db/storage";
import type { Database } from "@/types/database.types";
import type { Message } from "@/types/message";
import { afterCursor } from "./keyset";

// Conversation and message queries with the request-scoped client. RLS: participants
// only, and messages are hidden from both sides while a block exists (orchestrator
// decision); staff and parents read nothing. DM images are signed for 10 minutes.
type Db = SupabaseClient<Database>;

const MESSAGE_COLUMNS = "id, conversation_id, sender_id, body, image_path, read_at, deleted_at, created_at";
const DM_SIGNED_URL_SEC = 600; // spec: DM images are signed for 10 minutes

export type MessageRow = {
  id: string; conversation_id: string; sender_id: string; body: string | null; image_path: string | null;
  read_at: string | null; deleted_at: string | null; created_at: string;
};
export type ConversationRow = { id: string; user_lo: string; user_hi: string; last_message_at: string | null; created_at: string };

export async function selectPage(db: Db, conversationId: string, cursor: Cursor | null, take: number): Promise<MessageRow[]> {
  let query = db.from("messages").select(MESSAGE_COLUMNS).eq("conversation_id", conversationId);
  if (cursor) query = query.or(afterCursor(cursor, "desc"));
  const { data, error } = await query.order("created_at", { ascending: false }).order("id", { ascending: false }).limit(take);
  if (error) throw new Error("messages: page select failed");
  return data ?? [];
}

export async function insertMessage(
  db: Db,
  fields: { conversation_id: string; body: string | null; image_path: string | null },
): Promise<{ row: MessageRow | null; code: string | null }> {
  const { data, error } = await db.from("messages").insert(fields).select(MESSAGE_COLUMNS).single();
  return { row: data ?? null, code: error ? (error.code ?? "unknown") : null };
}

/** Sets read_at on the peer's unread messages; returns how many were updated. */
export async function markRead(db: Db, uid: string, conversationId: string): Promise<number> {
  const { data, error } = await db
    .from("messages").update({ read_at: new Date().toISOString() })
    .eq("conversation_id", conversationId).neq("sender_id", uid).is("read_at", null).select("id");
  if (error) throw new Error("messages: mark read failed");
  return (data ?? []).length;
}

export async function toMessages(db: Db, rows: MessageRow[]): Promise<Message[]> {
  const paths = rows.map((r) => r.image_path).filter((p): p is string => !!p);
  const urls = paths.length ? ((await signedUrls(db, DM_MEDIA_BUCKET, paths, DM_SIGNED_URL_SEC)) ?? []) : [];
  const urlOf = (p: string | null) => (p ? (urls[paths.indexOf(p)] ?? null) : null);
  return rows.map((r) => ({
    id: r.id, conversationId: r.conversation_id, senderId: r.sender_id, body: r.body, imageUrl: urlOf(r.image_path),
    readAt: r.read_at, deletedAt: r.deleted_at, createdAt: r.created_at,
  }));
}

export async function selectConversations(db: Db, take: number): Promise<ConversationRow[]> {
  const { data, error } = await db
    .from("conversations").select("id, user_lo, user_hi, last_message_at, created_at").eq("kind", "main")
    .order("last_message_at", { ascending: false, nullsFirst: false }).order("created_at", { ascending: false }).limit(take);
  if (error) throw new Error("messages: conversations select failed");
  return data ?? [];
}

/** Unread messages from the peer per conversation (visible rows only). */
export async function unreadCounts(db: Db, uid: string, ids: string[]): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  if (ids.length === 0) return counts;
  const { data, error } = await db
    .from("messages").select("conversation_id").in("conversation_id", ids).neq("sender_id", uid).is("read_at", null).limit(1000);
  if (error) throw new Error("messages: unread select failed");
  for (const r of data ?? []) counts.set(r.conversation_id, (counts.get(r.conversation_id) ?? 0) + 1);
  return counts;
}
