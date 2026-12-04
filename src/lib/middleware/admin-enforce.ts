import type { NextRequest, NextResponse } from "next/server";
import { aal2TimeFromAmr } from "@/lib/admin-session";
import { checkAdminSession } from "@/server/services/admin-session.service";
import { adminGate, gateResponse } from "./admin-gate";
import type { SessionState } from "./session-state";

// Proxy step for /admin/* and /api/admin/* (AC-M1-14..16): role, AAL2, admin-only areas
// and the 8-hour inactivity rule. Returns the blocking response, or null to continue.

type Claims = { sub?: string; aal?: string; amr?: unknown } | undefined;
type SignOut = { auth: { signOut: (o: { scope: "local" }) => Promise<unknown> } };

export async function enforceAdmin(
  request: NextRequest,
  supabase: SignOut,
  claims: Claims,
  state: SessionState,
  signedIn: boolean,
): Promise<NextResponse | null> {
  const verdict = adminGate({ pathname: request.nextUrl.pathname, signedIn, state, aal: claims?.aal ?? null });
  if (verdict === "pass") return null;
  if (verdict !== "check-session") return gateResponse(verdict, request);
  const alive = await checkAdminSession(claims!.sub!, aal2TimeFromAmr(claims?.amr), Math.floor(Date.now() / 1000));
  if (alive) return null;
  await supabase.auth.signOut({ scope: "local" });
  return gateResponse("expired", request);
}
