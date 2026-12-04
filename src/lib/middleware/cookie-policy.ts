import type { CookieOptions } from "@supabase/ssr";
import { DAY } from "@/lib/constants";

// Auth cookie policy shared by the proxy and the request-scoped server client (AC-M1-09).

export const REMEMBER_COOKIE = "remember_me";
export const REMEMBER_MAX_AGE = 30 * DAY;

export const rememberFrom = (value: string | undefined) => value === "1";

/**
 * Auth cookies are HttpOnly, Secure, SameSite=Lax. Without "remember me" they are
 * session cookies (no Max-Age/Expires); with it they last 30 days. Deletions stay deletions.
 */
export function applyCookiePolicy(options: CookieOptions, remember: boolean): CookieOptions {
  const { maxAge, expires, ...rest } = options;
  const base: CookieOptions = { ...rest, path: rest.path ?? "/", httpOnly: true, secure: true, sameSite: "lax" };
  if (maxAge === 0) return { ...base, maxAge: 0 };
  void expires;
  return remember ? { ...base, maxAge: REMEMBER_MAX_AGE } : base;
}
