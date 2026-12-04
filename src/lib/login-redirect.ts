import type { SessionProfile, Space } from "@/types/auth";

// Where a user lands after login and which areas a space may open (AC-M1-06).

export const HOME_BY_SPACE: Record<Space, string> = { teen: "/teen", main: "/feed" };
export const ADMIN_HOME = "/admin";
/** The only page a deactivated (deletion pending) account may open (AC-M1-20). */
export const DELETION_PAGE = "/settings/deletion";

/** Staff go to /admin, teens to /teen, everyone else to /feed. */
export function redirectFor(profile: Pick<SessionProfile, "space" | "role">): string {
  if (profile.role === "admin" || profile.role === "moderator") return ADMIN_HOME;
  return HOME_BY_SPACE[profile.space];
}

/**
 * Statuses that may not hold a normal session (SUSPENDED is returned to the client).
 * `deactivated` is handled before this check: it gets a session restricted to DELETION_PAGE.
 */
export function isBlockedStatus(status: SessionProfile["status"]): boolean {
  return status !== "active";
}
