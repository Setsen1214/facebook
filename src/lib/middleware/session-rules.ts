import { DELETION_PAGE, HOME_BY_SPACE } from "@/lib/login-redirect";
import type { AccountStatus, Space } from "@/types/auth";

// Pure redirect rules for the proxy (AC-M1-06, AC-M1-20). No I/O.

export type Area = "auth" | "main" | "teen" | "account" | "other";

const AUTH_PAGES = ["/register", "/login", "/forgot-password", "/verify-email"];
const MAIN_PAGES = ["/feed", "/verify", "/search", "/u", "/b", "/directory", "/messages", "/notifications", "/market", "/deals", "/scam-report", "/news", "/invites"];
/** Login-only pages under the public /scam-check prefix (the accused's response, M3). */
const SCAM_RESPOND = /^\/scam-check\/[^/]+\/respond\/?$/;
const under = (path: string, base: string) => path === base || path.startsWith(`${base}/`);

/** Public anonymous routes with cacheable responses: no session refresh, no Set-Cookie. */
const PUBLIC_ANON_ROUTES = ["/api/stats", "/api/health"];

/** True when the proxy must skip session refresh, activity touch and the ref cookie. */
export function isPublicAnonRoute(pathname: string): boolean {
  return PUBLIC_ANON_ROUTES.some((p) => under(pathname, p));
}

/** Area of a path. /reset-password is "other": it needs the recovery session. */
export function areaOf(pathname: string): Area {
  if (AUTH_PAGES.some((p) => under(pathname, p))) return "auth";
  if (under(pathname, "/teen")) return "teen";
  if (under(pathname, "/settings")) return "account";
  if (MAIN_PAGES.some((p) => under(pathname, p)) || SCAM_RESPOND.test(pathname)) return "main";
  return "other";
}

export type SessionInput = {
  pathname: string;
  signedIn: boolean;
  space: Space | null;
  status?: AccountStatus | null;
};

/**
 * Redirect target for this request, or null to continue.
 * A deactivated account (deletion pending) may open only DELETION_PAGE; its cancel and
 * logout Server Actions post to that same page, and static assets skip the proxy.
 */
export function sessionRedirect(input: SessionInput): string | null {
  const area = areaOf(input.pathname);
  if (!input.signedIn) return area === "main" || area === "teen" || area === "account" ? "/login" : null;
  if (input.status === "deactivated") return input.pathname === DELETION_PAGE ? null : DELETION_PAGE;
  if (area === "auth") return input.space ? HOME_BY_SPACE[input.space] : null;
  if (area === "main" && input.space === "teen") return HOME_BY_SPACE.teen;
  if (area === "teen" && input.space === "main") return HOME_BY_SPACE.main;
  return null;
}
