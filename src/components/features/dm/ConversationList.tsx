import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { VerifiedBadge } from "@/components/ui/VerifiedBadge";
import { formatRelative, t } from "@/lib/i18n/format";
import { dmCopy as m } from "@/lib/i18n/mn/dm";
import type { ConversationSummary } from "@/types/message";

// /messages list (AC-M2-23, AC-M2-25a): peer with badge, last activity, unread count; a
// conversation with a block stays listed with the "blocked" label.
export function ConversationList({ items }: { items: ConversationSummary[] }) {
  if (items.length === 0) return <EmptyState title={m.empty} />;
  return (
    <ul aria-label={m.conversations} className="flex flex-col divide-y divide-gray-200 rounded-xl border border-gray-200 bg-white">
      {items.map((c) => (
        <li key={c.id}>
          <Link href={`/messages/${c.id}`} className="flex min-h-16 items-center gap-3 p-3 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-blue-500">
            <Avatar name={c.peer.displayName || "?"} src={c.peer.avatarUrl} />
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5 font-semibold text-gray-900">
                {c.peer.displayName}
                {c.peer.verified && <VerifiedBadge compact />}
              </span>
              {c.lastMessageAt && <span className="block text-sm text-gray-700">{formatRelative(c.lastMessageAt)}</span>}
            </span>
            {c.blocked && <Badge tone="warning">{m.blockedLabel}</Badge>}
            {c.unread > 0 && <Badge tone="info">{t(m.unreadCount, { n: c.unread })}</Badge>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
