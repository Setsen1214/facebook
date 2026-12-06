// Report shapes (spec features M2, AC-M2-19..21, AC-M2-25).

export type ReportTarget = "post" | "comment" | "profile" | "business" | "message" | "article" | "note" | "teen_post" | "teen_group";
export type ReportReason = "spam" | "harassment" | "scam" | "impersonation" | "minor_safety" | "hate" | "other";
export type ReportStatus = "open" | "upheld" | "dismissed";
export type ReportPriority = "normal" | "high" | "urgent";

/** What the reporter sees of their own report. */
export type OwnReport = {
  id: string;
  targetType: ReportTarget;
  targetId: string;
  reason: ReportReason;
  status: ReportStatus;
  createdAt: string;
  decidedAt: string | null;
};

/** Staff queue row; details (snapshot, decision) come from report_details(). */
export type QueueReport = OwnReport & {
  reporterId: string;
  priority: ReportPriority;
  note: string | null;
  ageHours: number;
  slaBreached: boolean;
};

/** Staff detail from report_details(): the snapshot and the decision, if any. */
export type ReportDetail = QueueReport & {
  snapshot: unknown;
  decisionReason: string | null;
  isOwn: boolean;
  /** hide/remove exist only for posts, comments and businesses (moderate_content). */
  canModerate: boolean;
};
