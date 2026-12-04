import "server-only";
import { judgeAdminSession, type AdminSessionAction } from "@/lib/admin-session";
import { logger } from "@/lib/logger";
import { getServiceClient } from "@/server/db/service-client";

// admin_sessions bookkeeping (spec data 3, 6.3, AC-M1-16). System table without client
// access, so the service client is used (whitelisted: admin-*). Called by the proxy admin
// gate and by requireStaff() for Server Actions. Never stores more than ids and times.

const iso = (sec: number) => new Date(sec * 1000).toISOString();

/**
 * Applies the 8-hour inactivity rule for one staff user and returns whether the admin
 * session is still alive. Starts, refreshes or deletes the row as needed.
 */
export async function checkAdminSession(userId: string, aal2AtSec: number | null, nowSec: number): Promise<boolean> {
  const db = getServiceClient();
  const { data, error } = await db.from("admin_sessions").select("last_seen_at").eq("user_id", userId).maybeSingle();
  if (error) throw new Error("admin session read failed");
  const action: AdminSessionAction = judgeAdminSession(data ? { lastSeenAt: data.last_seen_at } : null, aal2AtSec, nowSec);
  if (action === "ok") return true;
  if (action === "expire") {
    await endAdminSession(userId);
    return false;
  }
  const write = action === "start"
    ? await db.from("admin_sessions").upsert(
        { user_id: userId, last_seen_at: iso(nowSec), aal2_at: aal2AtSec === null ? null : iso(aal2AtSec) },
        { onConflict: "user_id" },
      )
    : await db.from("admin_sessions").update({ last_seen_at: iso(nowSec) }).eq("user_id", userId);
  if (write.error) logger.warn("admin session write failed", { code: write.error.code });
  return true;
}

/** Removes the row: expiry, logout or a new login. */
export async function endAdminSession(userId: string): Promise<void> {
  const { error } = await getServiceClient().from("admin_sessions").delete().eq("user_id", userId);
  if (error) logger.warn("admin session delete failed", { code: error.code });
}
