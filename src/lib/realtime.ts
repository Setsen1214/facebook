import type { RealtimeChannel } from "@supabase/supabase-js";
import { getRealtimeClient } from "@/server/db/browser-client";

// Supabase Realtime subscriptions with the user's own session (AC-M2-17, AC-M2-23): the
// token comes from `getAuth` (a Server Action) and is refreshed one minute before it
// expires, so RLS decides which rows arrive. One client per page; channel names get a
// counter so two components never share one; subscribe() returns the unsubscribe.

export type RealtimeAuth = { uid: string; token: string; expiresAt: number };
export type AuthSource = () => Promise<RealtimeAuth | null>;
export type ChangeKind = "INSERT" | "UPDATE" | "DELETE";

let client: ReturnType<typeof getRealtimeClient> | null = null;
let source: AuthSource | null = null;
let cached: RealtimeAuth | null = null;
let seq = 0;

async function token(): Promise<string | null> {
  if (cached && cached.expiresAt * 1000 - Date.now() > 60_000) return cached.token;
  cached = source ? await source().catch(() => null) : null;
  return cached?.token ?? null;
}

/** The signed-in user's id and token, fetched once and then reused until near expiry. */
export async function realtimeUser(getAuth: AuthSource): Promise<RealtimeAuth | null> {
  source = getAuth;
  await token();
  return cached;
}

export type SubscribeOptions<R> = {
  channel: string;
  table: "messages" | "notifications";
  /** PostgREST-style filter, for example `conversation_id=eq.<uuid>`. */
  filter: string;
  onChange: (kind: ChangeKind, row: R) => void;
};

export function subscribe<R>(getAuth: AuthSource, opts: SubscribeOptions<R>): () => void {
  source = getAuth;
  client ??= getRealtimeClient(token);
  const db = client;
  const channel: RealtimeChannel = db
    .channel(`${opts.channel}:${++seq}`)
    .on("postgres_changes", { event: "*", schema: "public", table: opts.table, filter: opts.filter }, (payload) => {
      const row = (payload.eventType === "DELETE" ? payload.old : payload.new) as R;
      opts.onChange(payload.eventType as ChangeKind, row);
    });
  // Join only after the user's token is set, or the join would run as anon and fail.
  let closed = false;
  void db.realtime.setAuth().then(() => {
    if (!closed) channel.subscribe();
  });
  return () => {
    closed = true;
    void db.removeChannel(channel);
  };
}
