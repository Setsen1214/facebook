import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getEnv } from "@/config/env";
import { applyCookiePolicy, REMEMBER_COOKIE, rememberFrom } from "./cookie-policy";
import { ACTIVITY_COOKIE, activityCookieOptions, shouldTouchActivity } from "./activity";
import { enforceAdmin } from "./admin-enforce";
import { isAdminArea } from "./admin-gate";
import { applyRefCookie } from "./ref-cookie";
import { isPublicAnonRoute, sessionRedirect } from "./session-rules";
import { isGatedPath, spaceGate } from "./space-gate";
import { flagDefault } from "@/config/flags";
import { mustEndSession, parseSessionState, UNKNOWN_STATE } from "./session-state";
import type { Database } from "@/types/database.types";

// Session refresh, activity touch and redirects for src/proxy.ts (AC-M1-06, AC-M1-09, AC-M1-20).

export { applyCookiePolicy, REMEMBER_COOKIE, REMEMBER_MAX_AGE, rememberFrom } from "./cookie-policy";
export { areaOf, isPublicAnonRoute, sessionRedirect, type Area } from "./session-rules";

/** Refreshes the session cookies, sets the ref cookie, applies space redirects and the admin gate. */
export async function updateSession(request: NextRequest): Promise<NextResponse> {
  // A cacheable public response must never carry Set-Cookie (shared CDN cache).
  if (isPublicAnonRoute(request.nextUrl.pathname)) return NextResponse.next({ request });
  const env = getEnv();
  const remember = rememberFrom(request.cookies.get(REMEMBER_COOKIE)?.value);
  let response = NextResponse.next({ request });
  const supabase = createServerClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet, headers) => {
        for (const { name, value } of toSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of toSet) {
          response.cookies.set(name, value, applyCookiePolicy(options, remember));
        }
        for (const [key, value] of Object.entries(headers ?? {})) response.headers.set(key, value);
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  let signedIn = Boolean(data?.claims?.sub);
  const { pathname } = request.nextUrl;
  let state = UNKNOWN_STATE;
  if (signedIn) {
    const { data: raw, error } = await supabase.rpc("my_session_state");
    if (!error) state = parseSessionState(raw);
    // A suspend or ban ends every session, including a deletion-pending one (decision 3).
    if (mustEndSession(state)) {
      await supabase.auth.signOut({ scope: "local" });
      signedIn = false;
      state = UNKNOWN_STATE;
    }
  }
  const { space, status } = state;

  const nowSec = Math.floor(Date.now() / 1000);
  const touch = status === "active" && shouldTouchActivity(request.cookies.get(ACTIVITY_COOKIE)?.value, nowSec);
  if (touch) {
    const { error } = await supabase.rpc("touch_activity");
    if (!error) response.cookies.set(ACTIVITY_COOKIE, String(nowSec), activityCookieOptions);
  }

  await applyRefCookie(request, response, async (slug) => {
    const { data: active } = await supabase.rpc("is_active_source", { p_slug: slug });
    return active === true;
  });
  const flagOn = isGatedPath(pathname) ? await teenFlag(supabase) : false;
  const gate = status === "deactivated" ? null : spaceGate({ pathname, signedIn, space, flagOn });
  const target = gate ? gate.target : sessionRedirect({ pathname, signedIn, space, status });
  const blocked = target
    ? NextResponse.redirect(new URL(target, request.url))
    : isAdminArea(pathname)
      ? await enforceAdmin(request, supabase, data?.claims, state, signedIn)
      : null;
  return blocked ? carryCookies(response, blocked) : response;
}

/** teen_space for the space gate: DB value (anon may call is_feature_on), else env default. */
async function teenFlag(supabase: { rpc: (fn: "is_feature_on", args: { flag_name: string }) => PromiseLike<{ data: unknown; error: unknown }> }) {
  const { data, error } = await supabase.rpc("is_feature_on", { flag_name: "teen_space" });
  return !error && typeof data === "boolean" ? data : flagDefault("teen_space");
}

/** Copies refreshed or cleared auth cookies and no-store headers onto a blocking response. */
function carryCookies(from: NextResponse, to: NextResponse): NextResponse {
  for (const cookie of from.cookies.getAll()) to.cookies.set(cookie);
  for (const [key, value] of from.headers) if (key.startsWith("cache-") || key === "expires" || key === "pragma") to.headers.set(key, value);
  return to;
}
