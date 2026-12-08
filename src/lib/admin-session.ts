// Admin session rules (spec 6.3, AC-M1-16). Pure: the caller passes the clock.
// A staff session lives while it is used: 8 hours without activity end it. The row in
// admin_sessions is per user; `last_seen_at` is refreshed at most once per minute.
// A missing row is started only for a session whose TOTP step is itself recent, so a
// stolen old AAL2 cookie cannot open a new admin session after an expiry.

import { CLOCK_SKEW_SEC } from "./clock";

export { CLOCK_SKEW_SEC };
export const ADMIN_IDLE_SEC = 8 * 60 * 60;
export const ADMIN_TOUCH_SEC = 60;

export type AdminSessionRow = { lastSeenAt: string } | null;
export type AdminSessionAction = "ok" | "touch" | "start" | "expire";

const toSec = (iso: string) => Math.floor(new Date(iso).getTime() / 1000);

export function judgeAdminSession(row: AdminSessionRow, aal2AtSec: number | null, nowSec: number): AdminSessionAction {
  if (!row) {
    if (aal2AtSec === null) return "expire";
    const age = nowSec - aal2AtSec;
    return age >= -CLOCK_SKEW_SEC && age < ADMIN_IDLE_SEC ? "start" : "expire";
  }
  const lastSeen = toSec(row.lastSeenAt);
  if (!Number.isFinite(lastSeen)) return "expire";
  const idle = nowSec - lastSeen;
  if (idle >= ADMIN_IDLE_SEC) return "expire";
  return idle >= ADMIN_TOUCH_SEC ? "touch" : "ok";
}

type AmrEntry = { method?: unknown; timestamp?: unknown };

/** Time (epoch seconds) of the latest TOTP step in the JWT `amr` claim, or null. */
export function aal2TimeFromAmr(amr: unknown): number | null {
  if (!Array.isArray(amr)) return null;
  const times = (amr as AmrEntry[])
    .filter((e) => e && typeof e === "object" && e.method === "totp" && typeof e.timestamp === "number")
    .map((e) => e.timestamp as number);
  return times.length ? Math.max(...times) : null;
}

export type StaffLevel = "moderator" | "admin";

/** Admin implies moderator; plain users are never staff. */
export function staffAllows(role: string | null | undefined, min: StaffLevel): boolean {
  if (role === "admin") return true;
  return role === "moderator" && min === "moderator";
}
