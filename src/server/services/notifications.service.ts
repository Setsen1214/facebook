import "server-only";
import { toPage, type Cursor } from "@/lib/cursor";
import { fetchAuthors } from "@/server/db/queries/authors";
import * as q from "@/server/db/queries/notifications";
import { ok } from "@/server/http";
import { viewer } from "@/server/services/viewer.service";
import type { ApiResult } from "@/types/api";
import type { Notification, NotificationType } from "@/types/notification";
import type { Page } from "@/types/post";

// Notifications (spec features M2 GET /api/notifications, markNotificationsRead,
// AC-M2-17). Rows are written only by the DB (notify(): no self, muted or blocked
// actors); the owner reads them and sets read_at. Moderation rows have no actor and
// carry the staff reason of the hidden or removed item (AC-M2-21).

type ListInput = { cursor: Cursor | null; limit: number };

export async function listNotifications(input: ListInput): Promise<ApiResult<Page<Notification>>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { db } = who.data;
  const page = toPage(await q.selectPage(db, input.cursor, input.limit + 1), input.limit, (r) => ({ ts: r.created_at, id: r.id }));
  const system = page.items.filter((r) => r.type === "system" && r.target_type && r.target_id);
  const [actors, reasons] = await Promise.all([
    fetchAuthors(db, page.items.map((r) => r.actor_id)),
    q.selectModerationReasons(db, system.map((r) => ({ type: r.target_type!, id: r.target_id! }))),
  ]);
  const items = page.items.map((r) => ({
    id: r.id,
    type: r.type as NotificationType,
    actor: r.actor_id ? (actors.get(r.actor_id) ?? null) : null,
    targetType: r.target_type,
    targetId: r.target_id,
    readAt: r.read_at,
    createdAt: r.created_at,
    detail: r.type === "system" && r.target_id ? (reasons.get(r.target_id) ?? null) : null,
  }));
  return ok({ items, nextCursor: page.nextCursor });
}

export async function unreadCount(): Promise<ApiResult<{ unread: number }>> {
  const who = await viewer();
  if (!who.ok) return who;
  return ok({ unread: await q.countUnread(who.data.db) });
}

/** Marks the listed ids read, or every unread notification when ids is not given. */
export async function markNotificationsRead(ids?: string[]): Promise<ApiResult<{ updated: number }>> {
  const who = await viewer();
  if (!who.ok) return who;
  return ok({ updated: await q.markRead(who.data.db, ids) });
}
