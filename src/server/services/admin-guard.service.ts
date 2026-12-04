import "server-only";
import { aal2TimeFromAmr, staffAllows, type StaffLevel } from "@/lib/admin-session";
import { mustEndSession } from "@/lib/middleware/session-state";
import { fetchSessionState } from "@/server/db/queries/profiles";
import { getServerClient } from "@/server/db/server-client";
import { checkAdminSession } from "@/server/services/admin-session.service";
import { fail, ok } from "@/server/http";
import type { ApiResult } from "@/types/api";
import type { Role } from "@/types/auth";

// Server-side role gate for every admin page, action and route (spec 6.3, AC-M1-13..16).
// Role comes from user_roles through my_session_state(), never from JWT metadata.
// Staff must be at AAL2 (TOTP) inside a live admin session (8 h). Server Actions can be
// posted to any path, so actions call this guard themselves instead of trusting the proxy.

export type StaffContext = { userId: string; role: Exclude<Role, "user">; aal2AtSec: number | null };

export async function requireStaff(min: StaffLevel = "moderator"): Promise<ApiResult<StaffContext>> {
  const db = await getServerClient();
  const { data } = await db.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return fail("UNAUTHENTICATED");
  const state = await fetchSessionState(db);
  if (!state || mustEndSession(state) || state.status !== "active") return fail("FORBIDDEN");
  if (!staffAllows(state.role, "moderator")) return fail("FORBIDDEN");
  if (claims.aal !== "aal2") return fail("MFA_REQUIRED");
  if (!staffAllows(state.role, min)) return fail("FORBIDDEN");
  const aal2AtSec = aal2TimeFromAmr(claims.amr);
  // Same 8-hour inactivity rule as the proxy gate (actions can be posted to any path).
  if (!(await checkAdminSession(claims.sub, aal2AtSec, Math.floor(Date.now() / 1000)))) return fail("UNAUTHENTICATED");
  return ok({ userId: claims.sub, role: state.role as StaffContext["role"], aal2AtSec });
}
