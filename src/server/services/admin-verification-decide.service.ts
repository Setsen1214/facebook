import "server-only";
import { getEnv } from "@/config/env";
import { hmacBytes } from "@/lib/hmac";
import { reviewCopy } from "@/lib/i18n/copy/verification-admin";
import { selectReviewRow } from "@/server/db/queries/admin-verification";
import { getServerClient } from "@/server/db/server-client";
import { getServiceClient } from "@/server/db/service-client";
import { fail, ok } from "@/server/http";
import { requireStaff } from "@/server/services/admin-guard.service";
import { purgeRequestImages } from "@/server/services/admin-verification.service";
import type { DecideInput, UnlockInput } from "@/server/validators/verification.schema";
import type { ApiResult } from "@/types/api";
import type { Empty } from "@/types/auth";

// Decisions (AC-M1-34..38). The register number is turned into HMAC-SHA256 with the
// server-only ID_HMAC_PEPPER here and is never stored, returned or logged in plain form.
// decide_verification runs with the reviewer's own client (staff at aal2, audited in the DB).

const DB_ERRORS: Record<string, "FORBIDDEN" | "CONFLICT" | "VALIDATION"> = {
  "42501": "FORBIDDEN",
  P0002: "CONFLICT",
  "22023": "VALIDATION",
};

/** `\x<hex>` bytea literal of the register number's HMAC. */
export function registerHmac(normalized: string): string {
  return `\\x${hmacBytes(`register:${normalized}`, getEnv().ID_HMAC_PEPPER).toString("hex")}`;
}

export async function decideVerification(input: DecideInput): Promise<ApiResult<{ result: string }>> {
  const staff = await requireStaff();
  if (!staff.ok) return staff;
  const row = await selectReviewRow(getServiceClient(), input.requestId);
  if (!row) return fail("NOT_FOUND");
  if (row.user_id === staff.data.userId) return fail("FORBIDDEN", { fields: { _form: reviewCopy.ownRequest } });
  const db = await getServerClient();
  const { data, error } = await db.rpc("decide_verification", {
    p_request: input.requestId,
    p_decision: input.decision,
    p_reason_code: input.reasonCode,
    p_reason_note: input.reasonNote,
    p_hmac: input.decision === "approve" && input.registerNumber ? registerHmac(input.registerNumber) : undefined,
  });
  if (error) return fail(DB_ERRORS[error.code] ?? "INTERNAL");
  const result = String((data as { result?: string } | null)?.result ?? "");
  if (result === "duplicate") return fail("CONFLICT", { fields: { registerNumber: reviewCopy.duplicate } });
  await purgeRequestImages(row.user_id, row.id);
  return ok({ result });
}

export async function unlockVerification(input: UnlockInput): Promise<ApiResult<Empty>> {
  const staff = await requireStaff("admin");
  if (!staff.ok) return staff;
  const db = await getServerClient();
  const { error } = await db.rpc("unlock_verification", { p_user: input.userId, p_reason: input.reason });
  if (error) return fail(error.code === "P0002" ? "NOT_FOUND" : (DB_ERRORS[error.code] ?? "INTERNAL"));
  return ok({});
}
