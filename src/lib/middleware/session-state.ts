import type { AccountStatus, Role, Space } from "@/types/auth";

// The signed-in caller's state from the DB function my_session_state() (AC-M1-20a,
// orchestrator decision 3). Pure parsing and the rule that ends a session.

export type SessionState = { space: Space | null; status: AccountStatus | null; role: Role; sanctioned: boolean };

const STATUSES: readonly AccountStatus[] = ["active", "suspended", "banned", "deactivated", "deleted"];
const ROLES: readonly Role[] = ["user", "moderator", "admin"];
export const UNKNOWN_STATE: SessionState = { space: null, status: null, role: "user", sanctioned: false };

export function parseSessionState(raw: unknown): SessionState {
  const r = (raw ?? {}) as Record<string, unknown>;
  const space = r.space === "teen" || r.space === "main" ? r.space : null;
  const status = STATUSES.includes(r.status as AccountStatus) ? (r.status as AccountStatus) : null;
  const role = ROLES.includes(r.role as Role) ? (r.role as Role) : "user";
  return { space, status, role, sanctioned: r.sanctioned === true };
}

/**
 * True when the session must end now: an active suspend or ban (also on a deactivated,
 * deletion-pending account), or a suspended, banned or deleted status.
 * Deactivated without a sanction keeps its restricted session.
 */
export function mustEndSession(state: SessionState): boolean {
  if (state.sanctioned) return true;
  return state.status === "suspended" || state.status === "banned" || state.status === "deleted";
}
