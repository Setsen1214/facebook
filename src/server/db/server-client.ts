import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getEnv } from "@/config/env";
import { applyCookiePolicy, REMEMBER_COOKIE, REMEMBER_MAX_AGE, rememberFrom } from "@/lib/middleware/cookie-policy";
import type { Database } from "@/types/database.types";

// Request-scoped client: anon key + the user's JWT from cookies. RLS applies.
// Default client for every service (spec 4.3).
// `remember` (login only) sets the remember-me choice; otherwise it is read from its cookie.
// Auth cookies always get HttpOnly, Secure, SameSite=Lax (AC-M1-09).
export async function getServerClient(options: { remember?: boolean } = {}) {
  const env = getEnv();
  const store = await cookies();
  const remember = options.remember ?? rememberFrom(store.get(REMEMBER_COOKIE)?.value);
  return createServerClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (toSet) => {
        try {
          for (const { name, value, options: o } of toSet) store.set(name, value, applyCookiePolicy(o, remember));
          if (options.remember !== undefined) {
            const flag = applyCookiePolicy({ maxAge: REMEMBER_MAX_AGE }, remember);
            store.set(REMEMBER_COOKIE, remember ? "1" : "0", flag);
          }
        } catch {
          // Called from a Server Component: cookies are read-only there.
          // The proxy refreshes the session instead.
        }
      },
    },
  });
}

/**
 * Stateless anon client with no cookies. Used only to check a password again
 * (change password, change email, delete account) without replacing the session.
 */
export function getPasswordCheckClient() {
  const env = getEnv();
  return createClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
