import type { AccountStatus, Role, Space } from "./auth";

// Admin dashboard shapes (spec features M2 admin, AC-M2-29..31).

export type SanctionKind = "suspend" | "ban";
export type SanctionReasonCode = "spam" | "harassment" | "scam" | "impersonation" | "minor_safety" | "hate" | "ban_evasion" | "other";

/** One search result row. Never carries the email or the birthdate. */
export type AdminUserRow = {
  id: string;
  handle: string;
  displayName: string;
  space: Space;
  status: AccountStatus;
  role: Role;
  verified: boolean;
  createdAt: string;
};

export type SanctionView = {
  id: string;
  kind: SanctionKind;
  reasonCode: SanctionReasonCode;
  reason: string | null;
  startsAt: string;
  endsAt: string | null;
  liftedAt: string | null;
};

/** Detail page: age only (no birthdate), verification state and sanctions. */
export type AdminUserDetail = AdminUserRow & {
  age: number | null;
  locked: boolean;
  rejectionCount: number;
  sanctions: SanctionView[];
  activeSanction: SanctionView | null;
  isSelf: boolean;
};

export type CategoryKind = "business" | "listing";
export type AdminCategory = { id: string; kind: CategoryKind; slug: string; nameMn: string; sort: number; active: boolean };

export type ReturnRate = { eligible: number; returned: number; rate: number | null };
export type SourceRow = { slug: string; label: string; visits: number; signups: number };

/** Dashboard metrics (AC-M2-31); demo data excluded in the DB function. */
export type AdminMetrics = {
  users: number;
  verified: number;
  signupsToday: number;
  signups7d: number;
  perSource: SourceRow[];
  noSource: number;
  d1: ReturnRate;
  d7: ReturnRate;
  postsPerActiveUserWeek: number | null;
  openReports: number;
  queues: { oldestUrgent: string | null; oldestNormal: string | null; pendingVerifications: number; oldestVerification: string | null };
};
