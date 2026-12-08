"use client";

import Link from "next/link";
import { CountBadge } from "@/components/ui/CountBadge";
import { Icon } from "@/components/ui/Icon";
import { useUnreadCount } from "@/hooks/useUnreadCount";
import { t } from "@/lib/i18n/format";
import { notificationsCopy as m } from "@/lib/i18n/copy/dm";

// Mobile header bell with the live unread count from UnreadProvider.
export function NotificationBell() {
  const count = useUnreadCount() ?? 0;
  return (
    <Link href="/notifications" aria-label={t(m.bellLabel, { n: count })}
      className="relative inline-flex size-11 items-center justify-center rounded-full text-fg transition-[background-color] duration-150 ease-out hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40">
      <Icon name="bell" size={22} />
      <CountBadge count={count} className="right-0.5 top-0.5" />
    </Link>
  );
}
