import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";
import { CLOCK_SKEW_SEC } from "@/lib/clock";
import { parseSessionState, type SessionState } from "@/lib/middleware/session-state";
import type { AccountStatus, Role, SessionProfile, Space } from "@/types/auth";

// Profile queries for auth flows. Run with the request-scoped client, so RLS limits
// them to the signed-in user's own rows.
type Db = SupabaseClient<Database>;

/** Space, status and role of a user, or null when the rows are not readable. */
export async function fetchSessionProfile(db: Db, userId: string): Promise<SessionProfile | null> {
  const [profile, role] = await Promise.all([
    db.from("profiles").select("space, status").eq("id", userId).maybeSingle(),
    db.from("user_roles").select("role").eq("user_id", userId).maybeSingle(),
  ]);
  if (profile.error || role.error || !profile.data) return null;
  return {
    space: profile.data.space as Space,
    status: profile.data.status as AccountStatus,
    role: (role.data?.role ?? "user") as Role,
  };
}

/** The signed-in caller's space, status and active-sanction flag (DB my_session_state). */
export async function fetchSessionState(db: Db): Promise<SessionState | null> {
  const { data, error } = await db.rpc("my_session_state");
  return error ? null : parseSessionState(data);
}

export type OwnSanction = { reason_code: string; reason: string | null; ends_at: string | null };

/** The caller's newest sanction in force (own rows are readable), for the login message. */
export async function fetchOwnSanction(db: Db, userId: string): Promise<OwnSanction | null> {
  const now = new Date().toISOString();
  const started = new Date(Date.now() + CLOCK_SKEW_SEC * 1000).toISOString(); // DB-stamped start
  const { data } = await db.from("user_sanctions").select("reason_code, reason, ends_at")
    .eq("user_id", userId).is("lifted_at", null).lte("starts_at", started)
    .or(`ends_at.is.null,ends_at.gt.${now}`)
    .order("starts_at", { ascending: false }).limit(1).maybeSingle();
  return data ?? null;
}
