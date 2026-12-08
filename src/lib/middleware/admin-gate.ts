import { NextResponse, type NextRequest } from "next/server";
import { errorMessage } from "@/lib/i18n/copy/errors";
import { staffAllows, type StaffLevel } from "@/lib/admin-session";
import type { SessionState } from "./session-state";

// Admin gate rules for the proxy (spec 6.3, AC-M1-14, AC-M1-15, AC-M1-16, AC-M1-42).
// Pure decision plus the response it maps to. The 8-hour check is passed in as `alive`.

export const ADMIN_LOGIN = "/admin/login";
export const FORBIDDEN_PAGE = "/forbidden";
/** Admin-only areas; every other /admin page is open to moderators (queues). */
const ADMIN_ONLY = ["/admin/sources", "/admin/audit", "/api/admin/sources"];

const under = (path: string, base: string) => path === base || path.startsWith(`${base}/`);

export function isAdminArea(pathname: string): boolean {
  if (under(pathname, ADMIN_LOGIN)) return false;
  return under(pathname, "/admin") || under(pathname, "/api/admin");
}

export function requiredLevel(pathname: string): StaffLevel {
  return ADMIN_ONLY.some((p) => under(pathname, p)) ? "admin" : "moderator";
}

export type GateInput = { pathname: string; signedIn: boolean; state: SessionState; aal: string | null };
export type GateVerdict = "pass" | "login" | "mfa" | "forbidden" | "check-session";

export function adminGate(input: GateInput): GateVerdict {
  if (!input.signedIn) return "login";
  if (!staffAllows(input.state.role, "moderator") || input.state.status !== "active") return "forbidden";
  if (input.aal !== "aal2") return "mfa";
  if (!staffAllows(input.state.role, requiredLevel(input.pathname))) return "forbidden";
  return "check-session";
}

/** Response for a blocked request: JSON for /api/admin, redirect or 403 page otherwise. */
export function gateResponse(verdict: Exclude<GateVerdict, "pass" | "check-session"> | "expired", request: NextRequest) {
  const api = request.nextUrl.pathname.startsWith("/api/");
  const status = verdict === "forbidden" ? 403 : 401;
  if (api) {
    const code = verdict === "forbidden" ? "FORBIDDEN" : verdict === "mfa" ? "MFA_REQUIRED" : "UNAUTHENTICATED";
    return NextResponse.json({ ok: false, error: { code, message: errorMessage(code) } }, { status });
  }
  if (verdict === "forbidden") return NextResponse.rewrite(new URL(FORBIDDEN_PAGE, request.url), { status: 403 });
  const target = new URL(ADMIN_LOGIN, request.url);
  if (verdict === "expired") target.searchParams.set("expired", "1");
  return NextResponse.redirect(target);
}
