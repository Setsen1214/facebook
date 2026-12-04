"use client";

import { useEffect, useRef } from "react";
import { useApiList } from "@/hooks/useApiList";
import { realtimeAuthSource } from "@/hooks/useRealtimeNotifications";
import { realtimeUser, subscribe } from "@/lib/realtime";
import { markRead } from "@/server/actions/messages.actions";
import type { Message } from "@/types/message";

// One chat (AC-M2-23, AC-M2-25a): GET /api/messages pages (newest first) through
// useInfiniteList; Realtime (the user's own session, RLS) reports new rows and read
// receipts. A new row refetches page 1, so image URLs come signed from the server; a
// read_at change patches the row in place ("seen"). Opening the chat and every incoming
// message mark the chat read. Unsubscribes on unmount.

type Row = { id: string; sender_id: string; read_at: string | null };

export function useMessages(conversationId: string, enabled = true) {
  const list = useApiList<Message>("/messages", { conversationId }, { enabled });
  const { refreshHead, patch } = list;
  const me = useRef<string | null>(null);

  useEffect(() => {
    if (!enabled) return;
    void markRead({ conversationId });
    let stop: (() => void) | null = null;
    let cancelled = false;
    void realtimeUser(realtimeAuthSource).then((auth) => {
      if (!auth || cancelled) return;
      me.current = auth.uid;
      stop = subscribe<Row>(realtimeAuthSource, {
        channel: `messages:${conversationId}`,
        table: "messages",
        filter: `conversation_id=eq.${conversationId}`,
        onChange: (kind, row) => {
          if (kind === "UPDATE") return patch(row.id, (m) => ({ ...m, readAt: row.read_at }));
          if (kind !== "INSERT") return;
          void refreshHead();
          if (row.sender_id !== me.current) void markRead({ conversationId });
        },
      });
    });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [conversationId, enabled, patch, refreshHead]);

  return list;
}
