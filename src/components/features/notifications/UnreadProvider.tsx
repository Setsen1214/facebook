"use client";

import { useEffect, useState, type ReactNode } from "react";
import { NOTIFICATIONS_READ, useRealtimeNotifications } from "@/hooks/useRealtimeNotifications";
import { UnreadContext } from "@/hooks/useUnreadCount";
import { notificationsCopy as m } from "@/lib/i18n/copy/dm";

// The unread count (AC-M2-17) for the mobile bell and the desktop rail, from one Realtime
// subscription. It starts from the server and goes up live (own rows only, RLS); a new server
// count (after "mark all read" refreshes the layout, or the NOTIFICATIONS_READ event) resets
// the live extra. Changes are announced politely.
export function UnreadProvider({ initial, children }: { initial: number; children: ReactNode }) {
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
    <UnreadContext.Provider value={count}>
      {children}
      <span role="status" className="sr-only">{state.extra > 0 ? m.newArrived : ""}</span>
    </UnreadContext.Provider>
  );
}
