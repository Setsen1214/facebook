import "server-only";
import { CONSENT_VERSIONS } from "@/config/consent-versions";
import { getEnv } from "@/config/env";
import { scamCopy as m } from "@/lib/i18n/copy/scam";
import { phoneHmac, toBytea } from "@/lib/phone";
import { parseScamQuery } from "@/lib/scam-query";
import { scamError, toScamMatch, type ScamPublicRow } from "@/server/db/queries/scam";
import { getServerClient } from "@/server/db/server-client";
import { fail, ok } from "@/server/http";
import { checkLimit, rateLimited, subjects } from "@/server/services/rate-limit.service";
import { verifiedViewer, viewer } from "@/server/services/viewer.service";
import type { RespondScamInput, SubmitScamReportInput } from "@/server/validators/scam.schema";
import type { ApiResult } from "@/types/api";
import type { ScamCheckResult } from "@/types/scam";

// Scam reports and the public scam check (spec features M3, AC-M3-09..13). A phone is
// HMAC'd with PHONE_HMAC_PEPPER here and only the bytes go to the DB; the plain number is
// never stored, logged or returned. Submit: verified, consent, evidence, 5/day. Check:
// anon allowed, 30/min per IP hash, upheld entries only, a neutral answer when none match.

export async function submitScamReport(input: SubmitScamReportInput): Promise<ApiResult<{ id: string }>> {
  const who = await verifiedViewer("scam_report");
  if (!who.ok) return who;
  const phone = input.subjectKind === "phone" ? phoneHmac(input.subject, getEnv().PHONE_HMAC_PEPPER) : null;
  if (input.subjectKind === "phone" && !phone) return fail("VALIDATION", { fields: { subject: m.errors.phoneInvalid } });
  const { data, error } = await who.data.db.rpc("submit_scam_report", {
    p_id: input.reportId,
    p_subject_kind: input.subjectKind,
    p_handle: (input.subjectKind === "phone" ? null : input.subject) as string,
    p_phone_hmac: (phone ? toBytea(phone) : null) as string,
    p_scam_type: input.scamType,
    p_description: input.description,
    p_paths: input.evidencePaths,
    p_consent_version: CONSENT_VERSIONS.scam_report,
  });
  if (error) {
    if (!["42501", "22023", "P0002", "23505"].includes(error.code ?? "")) throw new Error("scam: submit failed");
    const code = error.code === "23505" ? "CONFLICT" : scamError(error.message);
    if (code === "VALIDATION") return fail(code, { fields: { evidencePaths: m.errors.evidenceRequired } });
    if (code === "NOT_FOUND") return fail("VALIDATION", { fields: { subject: m.errors.subjectNotFound } });
    return fail(code);
  }
  return ok({ id: data ?? input.reportId });
}

/** Public check by username, profile link or phone. `ip` is hashed before use. */
export async function checkScam(q: string, ip: string): Promise<ApiResult<ScamCheckResult>> {
  const decision = await checkLimit("scam_check", subjects.ip(ip));
  if (!decision.allowed) return rateLimited(decision);
  const parsed = parseScamQuery(q);
  if (!parsed) return ok({ matches: [], disclaimer: m.disclaimer });
  const db = await getServerClient();
  const args = parsed.kind === "phone"
    ? { p_phone_hmac: toBytea(phoneHmac(parsed.phone, getEnv().PHONE_HMAC_PEPPER)!) }
    : { p_handle: parsed.handle };
  const { data, error } = await db.rpc("scam_check", args);
  if (error) throw new Error("scam: check failed");
  return ok({ matches: ((data ?? []) as ScamPublicRow[]).map(toScamMatch), disclaimer: m.disclaimer });
}

/** The accused answers an upheld report about them (one open response at a time). */
export async function respondToScamReport(input: RespondScamInput): Promise<ApiResult<{ id: string }>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { data, error } = await who.data.db.rpc("respond_scam_report", { p_report: input.reportId, p_kind: input.kind, p_body: input.body });
  if (error) {
    if (!["42501", "23505"].includes(error.code ?? "")) throw new Error("scam: respond failed");
    return fail(scamError(error.message));
  }
  return ok({ id: data! });
}
