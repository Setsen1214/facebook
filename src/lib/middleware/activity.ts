// touch_activity throttle for the proxy (spec data 3: user_activity_days for D1/D7 and the
// admin 8 h inactivity check). At most one call per 5 minutes per browser session, tracked
// in a small HttpOnly session cookie holding the last call time (epoch seconds).

export const ACTIVITY_COOKIE = "act_at";
export const ACTIVITY_INTERVAL_SEC = 5 * 60;

/** True when the last recorded call is missing, malformed, in the future or 5+ minutes old. */
export function shouldTouchActivity(lastValue: string | undefined, nowSec: number): boolean {
  if (!lastValue || !/^\d{1,12}$/.test(lastValue)) return true;
  const last = Number(lastValue);
  return last > nowSec + 60 || nowSec - last >= ACTIVITY_INTERVAL_SEC;
}

export const activityCookieOptions = { path: "/", httpOnly: true, secure: true, sameSite: "lax" as const };
