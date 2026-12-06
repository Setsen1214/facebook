"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { InfiniteList } from "@/components/ui/InfiniteList";
import { VerifiedBadge } from "@/components/ui/VerifiedBadge";
import { useApiList } from "@/hooks/useApiList";
import { NOTIFICATIONS_READ, useRealtimeNotifications } from "@/hooks/useRealtimeNotifications";
import { formatRelative, t } from "@/lib/i18n/format";
import { notificationsCopy as m } from "@/lib/i18n/mn/dm";
import { markNotificationsRead } from "@/server/actions/notifications.actions";
import type { Notification } from "@/types/notification";

// /notifications (AC-M2-17): newest first through useInfiniteList, an unread dot (with
// text), live new rows through Realtime, and "mark all read". A deal opens its page; a
// staff decision on a scam report about the user opens the response form (M3); the M5
// promotion notice (turned 16) and an expired ID request (launch fix M6) open /verify.
function hrefOf(n: Notification): string | null {
  if (n.type === "message") return "/messages";
  if (n.type === "deal" && n.targetId) return `/deals/${n.targetId}`;
  if (n.type === "system" && n.targetType === "scam" && n.targetId) return `/scam-check/${n.targetId}/respond`;
  if (n.type === "system" && (n.targetType === "promotion" || n.targetType === "verification_expired")) return "/verify";
  return n.actor?.handle ? `/u/${n.actor.handle}` : null;
}

function Item({ n }: { n: Notification }) {
  const href = hrefOf(n);
  const text = <>{n.actor && <strong className="inline-flex items-center gap-1">{n.actor.displayName}{n.actor.verified && <VerifiedBadge compact />}</strong>} {n.targetType === "promotion" ? m.promotion : n.targetType === "verification_expired" ? m.verificationExpired : m.types[n.type]}</>;
  return (
    <div data-testid="notification" className={`flex items-center gap-3 rounded-xl border border-gray-200 p-3 ${n.readAt ? "bg-white" : "bg-blue-50"}`}>
      <Avatar name={n.actor?.displayName || m.system} src={n.actor?.avatarUrl} size="sm" />
      <p className="min-w-0 flex-1 text-gray-900">
        {href ? <Link href={href} className="hover:underline">{text}</Link> : text}
        {n.detail && <span className="block whitespace-pre-wrap break-words text-sm text-gray-900">{t(m.moderationReason, { reason: n.detail })}</span>}
        <span className="block text-sm text-gray-700"><time dateTime={n.createdAt}>{formatRelative(n.createdAt)}</time></span>
      </p>
      {!n.readAt && <span className="size-2.5 rounded-full bg-blue-700"><span className="sr-only">{m.unread}</span></span>}
    </div>
  );
}

export function NotificationList() {
  const router = useRouter();
  const list = useApiList<Notification>("/notifications");
  useRealtimeNotifications(() => void list.refreshHead());

  async function markAll() {
    const res = await markNotificationsRead({});
    if (!res.ok) return;
    const now = new Date().toISOString();
    for (const n of list.items) if (!n.readAt) list.patch(n.id, (x) => ({ ...x, readAt: now }));
    window.dispatchEvent(new Event(NOTIFICATIONS_READ));
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3">
      <Button variant="secondary" size="sm" className="self-end" onClick={() => void markAll()} disabled={!list.items.some((n) => !n.readAt)}>{m.markAllRead}</Button>
      <InfiniteList list={list} label={m.title} empty={<EmptyState title={m.empty} />} renderItem={(n) => <Item n={n} />} />
    </div>
  );
}
