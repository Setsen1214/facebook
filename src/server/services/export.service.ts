import "server-only";
import { getEnv } from "@/config/env";
import { ownerFilter, RPC_SECTIONS, TABLE_SECTIONS } from "@/lib/export-sections";
import { verifyReauth } from "@/lib/reauth";
import { getServerClient } from "@/server/db/server-client";
import { fail, ok } from "@/server/http";
import { checkLimit, rateLimited } from "@/server/services/rate-limit.service";
import type { ApiResult } from "@/types/api";

// Personal data export (AC-M1-19, PDPL). Needs a re-auth cookie from the last 10 minutes and
// is limited to 3 per day per user. Runs with the user's own client, so RLS limits every
// query to the user's rows; each query also filters by the user id. No ID images exist after
// a decision, and image paths are never exported.
// Every later user-data table is a section in lib/export-sections.ts (M6), at most
// SECTION_LIMIT rows each. Sections RLS can hide from their author come from export_my_rows.

const SECTION_LIMIT = 5000;
type Db = Awaited<ReturnType<typeof getServerClient>>;

async function sections(db: Db, uid: string): Promise<Record<string, unknown[]>> {
  const out: Record<string, unknown[]> = {};
  const [own, ...results] = await Promise.all([
    db.rpc("export_my_rows"),
    ...TABLE_SECTIONS.map((s) => db.from(s.table as "posts").select(s.columns).or(ownerFilter(s, uid)).limit(SECTION_LIMIT)),
  ]);
  if (own.error) throw new Error("export: own rows failed");
  results.forEach((r, i) => {
    if (r.error) throw new Error("export: section failed");
    out[TABLE_SECTIONS[i]!.key] = (r.data ?? []) as unknown[];
  });
  const rows = (own.data ?? {}) as Record<string, unknown[] | undefined>;
  for (const s of RPC_SECTIONS) out[s.key] = rows[s.key] ?? [];
  return out;
}

export type ExportContext = { reauthToken: string | null | undefined; nowSec: number };
export type ExportData = { exportedAt: string; account: { email: string | null; createdAt: string } } & Record<string, unknown>;

export async function exportMyData(ctx: ExportContext): Promise<ApiResult<ExportData>> {
  const db = await getServerClient();
  const { data: auth } = await db.auth.getUser();
  const user = auth.user;
  if (!user) return fail("UNAUTHENTICATED");
  if (!verifyReauth(ctx.reauthToken, user.id, ctx.nowSec, getEnv().REAUTH_SECRET)) return fail("UNAUTHENTICATED");

  const limit = await checkLimit("export", user.id, db);
  if (!limit.allowed) return rateLimited(limit);

  const uid = user.id;
  const [profile, privateRow, role, consents, sanctions, deletion] = await Promise.all([
    db.from("profiles").select("handle, display_name, bio, city, space, status, created_at").eq("id", uid).maybeSingle(),
    db.from("profile_private").select("birthdate, ref_source, last_login_at, created_at").eq("user_id", uid).maybeSingle(),
    db.from("user_roles").select("role, granted_at").eq("user_id", uid).maybeSingle(),
    db.from("consents").select("kind, version, granted_at").eq("user_id", uid).order("granted_at"),
    db.from("user_sanctions").select("kind, reason, starts_at, ends_at, lifted_at").eq("user_id", uid),
    db.from("account_deletion_requests").select("requested_at, cancelled_at").eq("user_id", uid).maybeSingle(),
  ]);
  const failed = [profile, privateRow, role, consents, sanctions, deletion].find((r) => r.error);
  if (failed) throw new Error("export: query failed");
  const more = await sections(db, uid);

  return ok({
    exportedAt: new Date(ctx.nowSec * 1000).toISOString(),
    account: { email: user.email ?? null, createdAt: user.created_at },
    profile: profile.data,
    private: privateRow.data,
    role: role.data,
    consents: consents.data ?? [],
    sanctions: sanctions.data ?? [],
    deletionRequest: deletion.data,
    ...more,
  });
}
