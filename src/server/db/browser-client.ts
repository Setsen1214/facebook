import { createBrowserClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { publicEnv } from "@/config/env";
import type { Database } from "@/types/database.types";

// Anon key + user JWT. Allowed only for lib/realtime subscriptions and showing
// Storage signed URLs. No table writes from the browser (spec 4.3).
export function getBrowserClient() {
  return createBrowserClient<Database>(publicEnv.supabaseUrl, publicEnv.supabaseAnonKey);
}

/**
 * Realtime-only client for lib/realtime. Auth cookies are HttpOnly, so the browser cannot
 * read the session: `accessToken` returns the signed-in user's own JWT (fetched through a
 * Server Action), and Realtime applies RLS with it. Auth APIs are disabled on this client.
 */
export function getRealtimeClient(accessToken: () => Promise<string | null>) {
  return createClient<Database>(publicEnv.supabaseUrl, publicEnv.supabaseAnonKey, { accessToken });
}
