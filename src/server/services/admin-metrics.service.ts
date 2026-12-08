import "server-only";
import { invitesCopy } from "@/lib/i18n/copy/invites";
import { getServerClient } from "@/server/db/server-client";
import { ok } from "@/server/http";
import { requireStaff } from "@/server/services/admin-guard.service";
import type { ApiResult } from "@/types/api";
import type { AdminMetrics, ReturnRate, SourceRow } from "@/types/admin";

// Dashboard metrics (AC-M2-31) from admin_metrics(): staff at aal2, own session, demo
// rows excluded in the DB. This file only shapes the numbers: rates are null when nobody
// is eligible yet (shown as "not enough data"), never 0 by division.

type Raw = {
  users: number; verified: number; signups_today: number; signups_7d: number;
  per_source: { slug: string; label: string | null; group?: string | null; visits: number; signups: number }[]; no_source: number;
  d1: { eligible: number; returned: number } | null; d7: { eligible: number; returned: number } | null;
  posts_week: number; active_week: number; open_reports: number;
  oldest_urgent: string | null; oldest_normal: string | null;
  pending_verifications: number; oldest_verification: string | null;
};

const num = (v: unknown) => Number(v) || 0;

export function rate(r: { eligible: number; returned: number } | null): ReturnRate {
  const eligible = num(r?.eligible);
  const returned = num(r?.returned);
  return { eligible, returned, rate: eligible > 0 ? returned / eligible : null };
}

export function shapeMetrics(raw: Raw): AdminMetrics {
  const active = num(raw.active_week);
  return {
    users: num(raw.users),
    verified: num(raw.verified),
    signupsToday: num(raw.signups_today),
    signups7d: num(raw.signups_7d),
    perSource: (raw.per_source ?? []).map((s): SourceRow => ({ slug: s.slug, label: s.group === "invites" ? invitesCopy.statsGroup : s.label ?? s.slug, visits: num(s.visits), signups: num(s.signups) })),
    noSource: num(raw.no_source),
    d1: rate(raw.d1),
    d7: rate(raw.d7),
    postsPerActiveUserWeek: active > 0 ? Math.round((num(raw.posts_week) / active) * 100) / 100 : null,
    openReports: num(raw.open_reports),
    queues: {
      oldestUrgent: raw.oldest_urgent, oldestNormal: raw.oldest_normal,
      pendingVerifications: num(raw.pending_verifications), oldestVerification: raw.oldest_verification,
    },
  };
}

export async function getMetrics(): Promise<ApiResult<AdminMetrics>> {
  const staff = await requireStaff();
  if (!staff.ok) return staff;
  const { data, error } = await (await getServerClient()).rpc("admin_metrics");
  if (error || !data) throw new Error("admin-metrics: rpc failed");
  return ok(shapeMetrics(data as unknown as Raw));
}
