import "server-only";
import { getServerClient } from "@/server/db/server-client";
import { fail, ok } from "@/server/http";
import { checkLimit, rateLimited, type LimitScope } from "@/server/services/rate-limit.service";
import type { ApiResult } from "@/types/api";

// The signed-in caller for M2 services: the request-scoped client (RLS applies) and uid.
// verifiedViewer() adds the server-side is_verified check (AC-M1-29) and, when a scope is
// given, counts one rate-limit event for the caller (spec 6, AC-M2-27).

export type Db = Awaited<ReturnType<typeof getServerClient>>;
export type Viewer = { db: Db; uid: string };

export async function viewer(): Promise<ApiResult<Viewer>> {
  const db = await getServerClient();
  const { data } = await db.auth.getClaims();
  const uid = data?.claims?.sub;
  return uid ? ok({ db, uid }) : fail("UNAUTHENTICATED");
}

export async function isVerified(db: Db, uid: string): Promise<boolean> {
  const { data, error } = await db.rpc("is_verified", { uid });
  if (error) throw new Error("viewer: is_verified failed");
  return data === true;
}

/** Signed in and verified; then one rate-limit event when `scope` is given. */
export async function verifiedViewer(scope?: LimitScope): Promise<ApiResult<Viewer>> {
  const v = await viewer();
  if (!v.ok) return v;
  if (!(await isVerified(v.data.db, v.data.uid))) return fail("NOT_VERIFIED");
  return scope ? limited(v.data, scope) : v;
}

/** Counts one event for the signed-in caller (the DB forces subject = auth.uid()). */
export async function limited(v: Viewer, scope: LimitScope): Promise<ApiResult<Viewer>> {
  const decision = await checkLimit(scope, "self", v.db);
  return decision.allowed ? ok(v) : rateLimited(decision);
}

/** Postgres error code of a failed write, mapped for callers. */
export function dbCode(error: { code?: string } | null | undefined): string | null {
  return error ? (error.code ?? "unknown") : null;
}
