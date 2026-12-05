import type { ScamMatch, ScamType } from "@/types/scam";

// scam_public rows to API shapes and scam function errors to API codes (AC-M3-11..13).
export type ScamPublicRow = {
  id: string | null; subject_handle: string | null; scam_type: string | null; decided_at: string | null;
  decision_summary: string | null; response: string | null; is_demo: boolean | null;
};

export const toScamMatch = (r: ScamPublicRow): ScamMatch => ({
  id: r.id ?? "",
  username: r.subject_handle,
  type: (r.scam_type ?? "other") as ScamType,
  date: r.decided_at,
  decisionSummary: r.decision_summary,
  response: r.response,
  isDemo: r.is_demo === true,
});

export type ScamErrorCode = "FORBIDDEN" | "NOT_VERIFIED" | "VALIDATION" | "NOT_FOUND" | "CONFLICT";

/** "submit_scam_report: evidence required" -> VALIDATION, and so on. */
export function scamError(message: string | undefined): ScamErrorCode {
  if (!message) return "FORBIDDEN";
  if (message.includes(": not_verified")) return "NOT_VERIFIED";
  if (message.includes("evidence required") || message.includes("consent required")) return "VALIDATION";
  if (message.includes("subject not found") || message.includes("not open")) return "NOT_FOUND";
  if (message.includes("already open")) return "CONFLICT";
  return "FORBIDDEN";
}
