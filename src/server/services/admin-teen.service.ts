import "server-only";
import { toPage, type Cursor } from "@/lib/cursor";
import { ageHours, isOverdue } from "@/lib/sla";
import { spotCheckSample } from "@/lib/spot-check";
import { openTeenReportIds, selectPendingTier, type TeenQueueRow } from "@/server/db/queries/admin-teen";
import { imagesOf } from "@/server/db/queries/teen-content";
import { getServerClient } from "@/server/db/server-client";
import { signedUrls, TEEN_MEDIA_BUCKET } from "@/server/db/storage";
import { ok } from "@/server/http";
import { requireStaff } from "@/server/services/admin-guard.service";
import { teenDbFail } from "@/server/teen-errors";
import type { PaginationInput } from "@/server/validators/pagination.schema";
import type { DecideTeenContentInput } from "@/server/validators/teen-content.schema";
import type { ApiResult } from "@/types/api";
import type { Page } from "@/types/post";
import type { SpotCheckLink, TeenQueueItem } from "@/types/teen";

// Staff teen moderation (spec features M5, AC-M5-07, AC-M5-12, AC-M5-13). Moderators at
// aal2 with their own session (RLS: is_staff). Queue: a cursor list of pending teen posts
// and groups, those with an open report first, then oldest first, 12 h SLA. Decisions go
// through decide_teen_content (reason required, audited). Spot-check: 10% of each day's new
// approved parent links, at least one. Never the service role.

export const TEEN_SLA_HOURS = 12;
const SPOT_DAYS = 7;
type Row = { id: string; created_at: string };

export function toItem(type: "post" | "group", r: Row & { authorId: string; text: string; images?: string[] }, urgent: boolean, now = new Date()): TeenQueueItem {
  return {
    type, id: r.id, authorId: r.authorId, text: r.text, images: r.images ?? [], priority: urgent ? "urgent" : "normal", createdAt: r.created_at,
    ageHours: ageHours(r.created_at, now), slaBreached: isOverdue(r.created_at, now, TEEN_SLA_HOURS),
  };
}

/**
 * Pending teen posts and groups as a cursor list (GET /api/admin/teen, AC-M6-13): items
 * with an open report first (tier 0), then the rest (tier 1), each oldest first.
 */
export async function listTeenQueue(page: PaginationInput): Promise<ApiResult<Page<TeenQueueItem>>> {
  const staff = await requireStaff();
  if (!staff.ok) return staff;
  const db = await getServerClient();
  const reported = await openTeenReportIds(db);
  const take = page.limit + 1;
  const c = page.cursor;
  let rows: (TeenQueueRow & { tier: number })[] = [];
  if (!c || (c.tier ?? 0) === 0) rows = (await selectPendingTier(db, reported, true, c, take)).map((r) => ({ ...r, tier: 0 }));
  if (rows.length < take) {
    const rest = await selectPendingTier(db, reported, false, c?.tier === 1 ? c : null, take - rows.length);
    rows = rows.concat(rest.map((r) => ({ ...r, tier: 1 })));
  }
  const { items, nextCursor } = toPage(rows, page.limit, (r): Cursor => ({ tier: r.tier, ts: r.created_at, id: r.id }));
  // Image posts are why posts are pending: staff see the images (signed, 10 min, staff RLS).
  const imgs = await imagesOf(db, items.filter((r) => r.type === "post").map((r) => r.id));
  const urls = imgs.length ? await signedUrls(db, TEEN_MEDIA_BUCKET, imgs.map((i) => i.path), 600) : [];
  const imagesFor = (id: string) => imgs.flatMap((img, i) => (img.post_id === id && urls?.[i] ? [urls[i]] : []));
  return ok({ items: items.map((r) => toItem(r.type, { ...r, images: imagesFor(r.id) }, r.tier === 0)), nextCursor });
}

export async function decideTeenContent(input: DecideTeenContentInput): Promise<ApiResult<Record<string, never>>> {
  const staff = await requireStaff();
  if (!staff.ok) return staff;
  const db = await getServerClient();
  const { error } = await db.rpc("decide_teen_content", { p_type: input.type, p_id: input.id, p_decision: input.decision, p_reason: input.reason });
  return error ? teenDbFail(error) : ok({});
}

export async function listLinkSpotCheck(now = new Date()): Promise<ApiResult<SpotCheckLink[]>> {
  const staff = await requireStaff();
  if (!staff.ok) return staff;
  const db = await getServerClient();
  const since = new Date(now.getTime() - SPOT_DAYS * 86_400_000).toISOString();
  const { data, error } = await db.from("parent_links").select("id, teen_id, parent_id, approved_at, birthdate_attested")
    .eq("status", "approved").gte("approved_at", since).order("approved_at", { ascending: false }).limit(1000);
  if (error) throw new Error("admin-teen: spot-check failed");
  const links = (data ?? []).filter((r) => r.approved_at).map((r) => ({
    id: r.id, teenId: r.teen_id, parentId: r.parent_id, approvedAt: r.approved_at as string, birthdateAttested: r.birthdate_attested,
  }));
  return ok(spotCheckSample(links));
}
