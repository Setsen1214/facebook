// Realtime probe: subscribes as a user (by email + password) to message inserts in one
// conversation, so tests can prove realtime applies the same select policies as REST.
import { createClient } from "@supabase/supabase-js";
import { stack } from "./admin";

export type Probe = { got: unknown[]; waitFor: (ms: number) => Promise<number>; stop: () => Promise<void> };

export async function listenMessages(email: string, password: string, conv: string): Promise<Probe> {
  const { url, anonKey } = stack();
  const auth = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await auth.auth.signInWithPassword({ email, password });
  if (error || !data.session) throw new Error(`realtime sign-in failed: ${error?.message}`);
  const token = data.session.access_token;
  const c = createClient(url, anonKey, { accessToken: async () => token }); // as lib/realtime
  await c.realtime.setAuth();
  const got: unknown[] = [];
  let ready = false; // the server confirms postgres_changes with a system message
  const ch = c.channel(`probe-${conv}-${Math.random().toString(36).slice(2)}`).on("system", {}, (m: { status?: string }) => {
    if (m.status === "ok") ready = true;
  }).on(
    "postgres_changes",
    { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${conv}` },
    (p) => got.push(p),
  );
  await new Promise<void>((resolve, reject) => {
    ch.subscribe((s) => (s === "SUBSCRIBED" ? resolve() : s !== "CLOSED" && reject(new Error(s))));
  });
  for (let t = 0; t < 15_000 && !ready; t += 100) await new Promise((r) => setTimeout(r, 100));
  await new Promise((r) => setTimeout(r, 500)); // a fresh stack needs a moment after the ack
  const waitFor = async (ms: number) => {
    for (let t = 0; t < ms && got.length === 0; t += 100) await new Promise((r) => setTimeout(r, 100));
    return got.length;
  };
  const stop = async () => {
    await c.removeAllChannels();
    c.realtime.disconnect();
  };
  return { got, waitFor, stop };
}
