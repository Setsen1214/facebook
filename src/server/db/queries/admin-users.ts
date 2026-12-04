import type { SupabaseClient } from "@supabase/supabase-js";
import type { Cursor } from "@/lib/cursor";
import type { Database } from "@/types/database.types";
import type { SanctionInput } from "@/server/validators/admin-users.schema";
import type { AdminUserRow, SanctionView } from "@/types/admin";
import type { AccountStatus, Role, Space } from "@/types/auth";

// Admin user management queries (AC-M2-29). Reads use the admin's own client (RLS,
// aal2). Role and sanction writes take the service client (only user_roles and
// user_sanctions, spec 4.3), always after an audit row.
type Db = SupabaseClient<Database>;
type SanctionRow = { id: string; kind: string; reason_code: string; reason: string | null; starts_at: string; ends_at: string | null; lifted_at: string | null };

export async function searchUsers(db: Db, q: string, limit: number, after: Cursor | null): Promise<AdminUserRow[]> {
  const { data, error } = await db.rpc("admin_search_users", {
    p_q: q, p_limit: limit, p_after_ts: after?.ts ?? undefined, p_after_id: after?.id ?? undefined,
  });
  if (error) throw new Error("admin-users: search failed");
  return (data ?? []).map((r) => ({
    id: r.id, handle: r.handle, displayName: r.display_name, space: r.space as Space,
    status: r.status as AccountStatus, role: r.role as Role, verified: r.verified, createdAt: r.created_at,
  }));
}

export const toSanction = (r: SanctionRow): SanctionView => ({
  id: r.id, kind: r.kind as SanctionView["kind"], reasonCode: r.reason_code as SanctionView["reasonCode"],
  reason: r.reason, startsAt: r.starts_at, endsAt: r.ends_at, liftedAt: r.lifted_at,
});

export async function selectUser(db: Db, id: string) {
  const [p, role, v, pp, s] = await Promise.all([
    db.from("profiles").select("id, handle, display_name, space, status, created_at").eq("id", id).maybeSingle(),
    db.from("user_roles").select("role").eq("user_id", id).maybeSingle(),
    db.from("verifications").select("verified, locked, rejection_count").eq("user_id", id).maybeSingle(),
    db.from("profile_private_staff").select("birthdate").eq("user_id", id).maybeSingle(),
    db.from("user_sanctions").select("id, kind, reason_code, reason, starts_at, ends_at, lifted_at").eq("user_id", id).order("starts_at", { ascending: false }).limit(20),
  ]);
  if (p.error || s.error) throw new Error("admin-users: detail failed");
  if (!p.data) return null;
  return {
    profile: p.data, role: (role.data?.role ?? "user") as Role, verification: v.data,
    birthdate: pp.data?.birthdate ?? null, sanctions: (s.data ?? []).map(toSanction),
  };
}

/** Service client only. */
export async function upsertRole(service: Db, userId: string, role: Role, by: string): Promise<void> {
  const { error } = await service.from("user_roles").upsert({ user_id: userId, role, granted_by: by, granted_at: new Date().toISOString() });
  if (error) throw new Error("admin-users: role write failed");
}

/** Service client only. */
export async function insertSanction(service: Db, input: SanctionInput, by: string): Promise<void> {
  const { error } = await service.from("user_sanctions").insert({
    user_id: input.userId, kind: input.kind, reason_code: input.reasonCode, reason: input.reason,
    ends_at: input.endsAt, created_by: by,
  });
  if (error) throw new Error("admin-users: sanction write failed");
}

/** Service client only: lifts every sanction still in force. Returns how many. */
export async function liftSanctions(service: Db, userId: string, by: string): Promise<number> {
  const { data, error } = await service.from("user_sanctions")
    .update({ lifted_at: new Date().toISOString(), lifted_by: by })
    .eq("user_id", userId).is("lifted_at", null).select("id");
  if (error) throw new Error("admin-users: lift failed");
  return (data ?? []).length;
}
