import "server-only";
import { fetchAuthors } from "@/server/db/queries/authors";
import { getServerClient } from "@/server/db/server-client";
import { signedUrls } from "@/server/db/storage";
import { fail, ok } from "@/server/http";
import { requireStaff } from "@/server/services/admin-guard.service";
import type { ApiResult } from "@/types/api";
import type { Empty } from "@/types/auth";
import type { ScamQueueItem, ScamResponseItem, ScamType } from "@/types/scam";

// Staff scam handling (spec features M3, AC-M3-13, AC-M3-14, AC-M3-16). Moderators and
// admins at aal2 with their own session (RLS, never the service role). Evidence opens
// through 10-minute signed URLs that storage RLS allows only to staff and the reporter.
// Decisions need a reason; the DB functions write the audit row and the notifications.

export const SCAM_EVIDENCE_BUCKET = "scam-evidence";
const QUEUE_SIZE = 50;
const SIGNED_URL_SEC = 600;
const DECIDE_ERRORS: Record<string, "VALIDATION" | "NOT_FOUND" | "FORBIDDEN"> = { "22023": "VALIDATION", P0002: "NOT_FOUND", "42501": "FORBIDDEN" };

type Row = { id: string; reporter_id: string; subject_kind: string; subject_username: string | null; subject_profile_id: string | null; scam_type: string; description: string; status: string; created_at: string; scam_evidence: { path: string }[] | null };

/** Open reports, oldest first, with evidence links. */
export async function listScamQueue(): Promise<ApiResult<ScamQueueItem[]>> {
  const staff = await requireStaff();
  if (!staff.ok) return staff;
  const db = await getServerClient();
  const { data, error } = await db.from("scam_reports")
    .select("id, reporter_id, subject_kind, subject_username, subject_profile_id, scam_type, description, status, created_at, scam_evidence(path)")
    .eq("status", "open").order("created_at").limit(QUEUE_SIZE);
  if (error) throw new Error("admin-scam: queue failed");
  const rows = (data ?? []) as unknown as Row[];
  const authors = await fetchAuthors(db, rows.map((r) => r.subject_profile_id));
  return ok(await Promise.all(rows.map(async (r): Promise<ScamQueueItem> => {
    const paths = (r.scam_evidence ?? []).map((e) => e.path);
    return {
      id: r.id, subjectKind: r.subject_kind as ScamQueueItem["subjectKind"],
      subjectHandle: (r.subject_profile_id && authors.get(r.subject_profile_id)?.handle) || r.subject_username,
      scamType: r.scam_type as ScamType, description: r.description, status: "open", createdAt: r.created_at,
      evidenceUrls: paths.length ? ((await signedUrls(db, SCAM_EVIDENCE_BUCKET, paths, SIGNED_URL_SEC)) ?? []) : [],
      isOwn: r.reporter_id === staff.data.userId || r.subject_profile_id === staff.data.userId,
    };
  })));
}

/** Open responses and appeals, oldest first. */
export async function listScamResponses(): Promise<ApiResult<ScamResponseItem[]>> {
  const staff = await requireStaff();
  if (!staff.ok) return staff;
  const db = await getServerClient();
  const { data, error } = await db.from("scam_responses").select("id, report_id, kind, body, created_at")
    .eq("status", "open").order("created_at").limit(QUEUE_SIZE);
  if (error) throw new Error("admin-scam: responses failed");
  return ok((data ?? []).map((r) => ({ id: r.id, reportId: r.report_id, kind: r.kind as ScamResponseItem["kind"], body: r.body, createdAt: r.created_at })));
}

type Decision = { id: string; decision: string; reason: string };

async function decide(fn: "decide_scam_report" | "decide_scam_response", input: Decision): Promise<ApiResult<Empty>> {
  const staff = await requireStaff();
  if (!staff.ok) return staff;
  const db = await getServerClient();
  const { error } = await db.rpc(fn, { p_id: input.id, p_decision: input.decision, p_reason: input.reason });
  if (!error) return ok({});
  const mapped = DECIDE_ERRORS[error.code ?? ""];
  if (!mapped) throw new Error(`admin-scam: ${fn} failed`);
  return fail(mapped);
}

export const decideScamReport = (input: Decision) => decide("decide_scam_report", input);
export const decideScamResponse = (input: Decision) => decide("decide_scam_response", input);
