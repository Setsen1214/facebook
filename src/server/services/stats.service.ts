import "server-only";
import { invitesCopy } from "@/lib/i18n/copy/invites";
import { statsCopy } from "@/lib/i18n/copy/stats";
import { getServerClient } from "@/server/db/server-client";
import { ok } from "@/server/http";
import type { ApiResult } from "@/types/api";
import type { PublicStats, SourceCount } from "@/types/stats";

// Public growth stats (AC-M1-26) from the stats_public view: anon readable, demo rows
// excluded and the min-3 rule applied in the DB. The folded row (label null) is "other";
// all invite links are one row with group "invites" (AC-M6-03).

type RawSource = { label?: unknown; count?: unknown; group?: unknown };

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : Number(v ?? 0) || 0);

export function toPerSource(raw: unknown): SourceCount[] {
  if (!Array.isArray(raw)) return [];
  return (raw as RawSource[]).map((r) => ({
    label: r.group === "invites" ? invitesCopy.statsGroup : typeof r.label === "string" ? r.label : statsCopy.other,
    count: num(r.count),
  }));
}

export async function getPublicStats(): Promise<ApiResult<PublicStats>> {
  const db = await getServerClient();
  const { data, error } = await db.from("stats_public").select("users, verified, waitlist, per_source, updated_at").single();
  if (error || !data) throw new Error("stats: select failed");
  return ok({
    users: num(data.users),
    verified: num(data.verified),
    waitlist: num(data.waitlist),
    perSource: toPerSource(data.per_source),
    updatedAt: data.updated_at ?? new Date().toISOString(),
  });
}
