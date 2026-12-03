import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getEnv } from "@/config/env";
import type { Database } from "@/types/database.types";

// Service role: bypasses RLS. Whitelisted files only (spec 4.3, lint rule).
// Each use writes an audit row or is a system job.
let client: ReturnType<typeof createClient<Database>> | undefined;

export function getServiceClient() {
  const env = getEnv();
  client ??= createClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return client;
}
