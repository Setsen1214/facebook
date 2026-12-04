"use client";

import { useEffect, useRef } from "react";
import { realtimeUser, subscribe, type AuthSource } from "@/lib/realtime";
import { realtimeAuth } from "@/server/actions/realtime.actions";

// New notification rows for the signed-in user, live (AC-M2-17). RLS on notifications
// lets Realtime deliver only the caller's own rows; the filter just narrows the stream.
// Unsubscribes on unmount.

export const realtimeAuthSource: AuthSource = async () => {
  const res = await realtimeAuth();
  return res.ok ? res.data : null;
};

/** Window event sent after "mark all read", so the header bell drops its live count. */
export const NOTIFICATIONS_READ = "notifications:read";

type Row = { id: string; user_id: string; read_at: string | null };

export function useRealtimeNotifications(onNew: (row: Row) => void, enabled = true) {
  const handler = useRef(onNew);
  useEffect(() => {
    handler.current = onNew;
  });

  useEffect(() => {
    if (!enabled) return;
    let stop: (() => void) | null = null;
    let cancelled = false;
    void realtimeUser(realtimeAuthSource).then((me) => {
      if (!me || cancelled) return;
      stop = subscribe<Row>(realtimeAuthSource, {
        channel: `notifications:${me.uid}`,
        table: "notifications",
        filter: `user_id=eq.${me.uid}`,
        onChange: (kind, row) => {
          if (kind === "INSERT") handler.current(row);
        },
      });
    });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [enabled]);
}
