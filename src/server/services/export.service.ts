import "server-only";
import { getEnv } from "@/config/env";
import { verifyReauth } from "@/lib/reauth";
import { getServerClient } from "@/server/db/server-client";
import { fail, ok } from "@/server/http";
import { checkLimit, rateLimited } from "@/server/services/rate-limit.service";
import type { ApiResult } from "@/types/api";

// Personal data export (AC-M1-19, PDPL). Needs a re-auth cookie from the last 10 minutes and
// is limited to 3 per day per user. Runs with the user's own client, so RLS limits every
// query to the user's rows; each query also filters by the user id. No ID images exist after
// a decision, and image paths are never exported.
// Later milestones add sections here: posts, comments, messages sent, follows, listings,
// verification status (M1 Part D, M2, M3).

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

  return ok({
    exportedAt: new Date(ctx.nowSec * 1000).toISOString(),
    account: { email: user.email ?? null, createdAt: user.created_at },
    profile: profile.data,
    private: privateRow.data,
    role: role.data,
    consents: consents.data ?? [],
    sanctions: sanctions.data ?? [],
    deletionRequest: deletion.data,
  });
}
