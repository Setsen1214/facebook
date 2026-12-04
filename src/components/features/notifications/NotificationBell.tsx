"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { NOTIFICATIONS_READ, useRealtimeNotifications } from "@/hooks/useRealtimeNotifications";
import { t } from "@/lib/i18n/format";
import { notificationsCopy as m } from "@/lib/i18n/mn/dm";

// Header bell with the unread count (AC-M2-17). The count starts from the server and goes
// up live through Realtime (own rows only, RLS); a new server count (after "mark all
// read" refreshes the layout, or the NOTIFICATIONS_READ event) resets the live extra. Changes are announced politely.
export function NotificationBell({ initial }: { initial: number }) {
  const [state, setState] = useState({ base: initial, extra: 0 });
  if (state.base !== initial) setState({ base: initial, extra: 0 });
  useRealtimeNotifications(() => setState((s) => ({ ...s, extra: s.extra + 1 })));
  useEffect(() => {
    const reset = () => setState((s) => ({ ...s, extra: 0 }));
    window.addEventListener(NOTIFICATIONS_READ, reset);
    return () => window.removeEventListener(NOTIFICATIONS_READ, reset);
  }, []);
  const count = initial + (state.base === initial ? state.extra : 0);
  return (
    <>
      <Link href="/notifications" aria-label={t(m.bellLabel, { n: count })}
        className="relative inline-flex size-11 items-center justify-center rounded-full hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500">
        <span aria-hidden="true">🔔</span>
        {count > 0 && (
          <span aria-hidden="true" data-testid="unread-count" className="absolute right-0 top-0 min-w-5 rounded-full bg-red-700 px-1 text-center text-xs font-bold text-white">
            {count > 99 ? "99+" : count}
          </span>
        )}
      </Link>
      <span role="status" className="sr-only">{state.extra > 0 ? m.newArrived : ""}</span>
    </>
  );
}
