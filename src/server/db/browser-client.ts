import { createBrowserClient } from "@supabase/ssr";
import { publicEnv } from "@/config/env";
import type { Database } from "@/types/database.types";

// Anon key + user JWT. Allowed only for lib/realtime subscriptions and showing
// Storage signed URLs. No table writes from the browser (spec 4.3).
export function getBrowserClient() {
  return createBrowserClient<Database>(publicEnv.supabaseUrl, publicEnv.supabaseAnonKey);
}
