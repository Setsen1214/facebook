import "server-only";
import { randomBytes } from "node:crypto";
import { CONSENT_VERSIONS } from "@/config/consent-versions";
import { IMAGE_EXT, IMAGE_MIME } from "@/lib/magic-bytes";
import { fetchSessionState } from "@/server/db/queries/profiles";
import * as q from "@/server/db/queries/verification";
import { getServerClient } from "@/server/db/server-client";
import { ID_DOCS_BUCKET, uploadObject } from "@/server/db/storage";
import { fail, ok } from "@/server/http";
import { checkLimit, rateLimited } from "@/server/services/rate-limit.service";
import type { IdImage } from "@/server/validators/verification.schema";
import type { ApiResult } from "@/types/api";
import type { VerificationStatus } from "@/types/verification";

// User side of ID verification (AC-M1-30..32, AC-M1-36): consent + draft, upload into
// id-docs/<uid>/<request_id>/ with the user's own client, submit (5 per day), status.

type Db = Awaited<ReturnType<typeof getServerClient>>;
type Me = { db: Db; uid: string };

async function me(): Promise<ApiResult<Me>> {
  const db = await getServerClient();
  const { data } = await db.auth.getClaims();
  const uid = data?.claims?.sub;
  if (!uid) return fail("UNAUTHENTICATED");
  return ok({ db, uid });
}

async function statusOf(db: Db, uid: string): Promise<VerificationStatus> {
  const base = { requestId: null, reasonCode: null, reasonNote: null, rejectionCount: 0 };
  const session = await fetchSessionState(db);
  if (session?.space !== "main") return { ...base, state: "not_main" };
  const [v, r] = await Promise.all([q.selectMyVerification(db, uid), q.selectMyLatestRequest(db, uid)]);
  const out = { ...base, rejectionCount: v?.rejection_count ?? 0, requestId: r?.id ?? null };
  if (v?.verified && !v.locked) return { ...out, state: "approved" };
  if (v?.locked) return { ...out, state: "locked", reasonCode: r?.reason_code ?? null, reasonNote: r?.reason_note ?? null };
  if (r?.status === "pending") return { ...out, state: r.submitted_at ? "pending" : "draft" };
  if (r?.status === "rejected") return { ...out, state: "rejected", reasonCode: r.reason_code, reasonNote: r.reason_note };
  return { ...out, state: "not_started" };
}

type Ctx = Me & { s: VerificationStatus };

async function context(): Promise<ApiResult<Ctx>> {
  const who = await me();
  if (!who.ok) return who;
  return ok({ ...who.data, s: await statusOf(who.data.db, who.data.uid) });
}

export async function getStatus(): Promise<ApiResult<VerificationStatus>> {
  const c = await context();
  return c.ok ? ok(c.data.s) : c;
}

/** Logs the id_verification consent and opens (or reuses) the draft request. */
export async function startVerification(): Promise<ApiResult<{ requestId: string }>> {
  const c = await context();
  if (!c.ok) return c;
  const { db, uid, s } = c.data;
  if (s.state === "not_main" || s.state === "locked") return fail("FORBIDDEN");
  if (s.state === "pending" || s.state === "approved") return fail("CONFLICT");
  if (s.state === "draft" && s.requestId) return ok({ requestId: s.requestId });
  await q.insertConsent(db, uid, CONSENT_VERSIONS.id_verification);
  const id = await q.insertDraft(db, uid);
  return id ? ok({ requestId: id }) : fail("FORBIDDEN");
}

export async function uploadIdImage(image: IdImage): Promise<ApiResult<{ path: string }>> {
  const c = await context();
  if (!c.ok) return c;
  const { db, uid, s } = c.data;
  if (s.state !== "draft" || !s.requestId) return fail("CONFLICT");
  const name = `${image.kind}-${randomBytes(4).toString("hex")}.${IMAGE_EXT[image.imageKind]}`;
  const path = `${uid}/${s.requestId}/${name}`;
  const stored = await uploadObject(db, ID_DOCS_BUCKET, path, image.bytes, IMAGE_MIME[image.imageKind]);
  return stored ? ok({ path }) : fail("INTERNAL");
}

export async function submitVerification(frontPath: string, selfiePath: string): Promise<ApiResult<{ requestId: string }>> {
  const c = await context();
  if (!c.ok) return c;
  const { db, s } = c.data;
  if (s.state === "locked" || s.state === "not_main") return fail("FORBIDDEN");
  if (s.state !== "draft" || !s.requestId) return fail("CONFLICT");
  const limit = await checkLimit("verification_submit", "self", db);
  if (!limit.allowed) return rateLimited(limit);
  const code = await q.submitDraft(db, s.requestId, frontPath, selfiePath);
  if (code === "22023") return fail("VALIDATION");
  if (code) return fail(code === "P0002" ? "CONFLICT" : "INTERNAL");
  return ok({ requestId: s.requestId });
}
