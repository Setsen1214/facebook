import "server-only";
import { ageHours, isOverdue } from "@/lib/sla";
import { spotCheckSample } from "@/lib/spot-check";
import { imagesOf } from "@/server/db/queries/teen-content";
import { getServerClient } from "@/server/db/server-client";
import { signedUrls, TEEN_MEDIA_BUCKET } from "@/server/db/storage";
import { ok } from "@/server/http";
import { requireStaff } from "@/server/services/admin-guard.service";
import { teenDbFail } from "@/server/teen-errors";
import type { DecideTeenContentInput } from "@/server/validators/teen-content.schema";
import type { ApiResult } from "@/types/api";
import type { SpotCheckLink, TeenQueueItem } from "@/types/teen";

// Staff teen moderation (spec features M5, AC-M5-07, AC-M5-12, AC-M5-13). Moderators at
// aal2 with their own session (RLS: is_staff). Queue: pending teen posts and groups, those
// with an open report first, then oldest first, 12 h SLA. Decisions go through
// decide_teen_content (reason required, audited). Spot-check: 10% of each day's new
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

/** Urgent first, then oldest first. */
export const queueOrder = (a: TeenQueueItem, b: TeenQueueItem) =>
  a.priority !== b.priority ? (a.priority === "urgent" ? -1 : 1) : Date.parse(a.createdAt) - Date.parse(b.createdAt);

const QUEUE_LIMIT = 100;
const REPORT_LIMIT = 100;
const NONE = { data: [] as never[], error: null };
const uniq = <T extends { id: string }>(rows: T[]) => [...new Map(rows.map((r) => [r.id, r])).values()];

export async function listTeenQueue(): Promise<ApiResult<TeenQueueItem[]>> {
  const staff = await requireStaff();
  if (!staff.ok) return staff;
  const db = await getServerClient();
  // Reported items always make the list; the rest are the oldest (ordered BEFORE the limit).
  // The oldest REPORT_LIMIT open reports keep the `.in()` id list (a URL) short (review N4).
  const reports = await db.from("reports").select("target_id").eq("status", "open")
    .in("target_type", ["teen_post", "teen_group"]).order("created_at", { ascending: true }).limit(REPORT_LIMIT);
  if (reports.error) throw new Error("admin-teen: queue failed");
  const rep = [...new Set((reports.data ?? []).flatMap((r) => (r.target_id ? [r.target_id] : [])))];
  const reported = new Set(rep);
  const postQ = () => db.from("teen_posts").select("id, author_id, body, created_at").eq("status", "pending");
  const groupQ = () => db.from("teen_groups").select("id, created_by, name, created_at").eq("status", "pending");
  const [oldP, repP, oldG, repG] = await Promise.all([
    postQ().order("created_at", { ascending: true }).limit(QUEUE_LIMIT), rep.length ? postQ().in("id", rep) : NONE,
    groupQ().order("created_at", { ascending: true }).limit(QUEUE_LIMIT), rep.length ? groupQ().in("id", rep) : NONE,
  ]);
  if (oldP.error || repP.error || oldG.error || repG.error) throw new Error("admin-teen: queue failed");
  const posts = { data: uniq([...(repP.data ?? []), ...(oldP.data ?? [])]) };
  const groups = { data: uniq([...(repG.data ?? []), ...(oldG.data ?? [])]) };
  // Image posts are why posts are pending: staff see the images (signed, 10 min, staff RLS).
  const imgs = await imagesOf(db, (posts.data ?? []).map((r) => r.id));
  const urls = imgs.length ? await signedUrls(db, TEEN_MEDIA_BUCKET, imgs.map((i) => i.path), 600) : [];
  const imagesFor = (id: string) => imgs.flatMap((img, i) => (img.post_id === id && urls?.[i] ? [urls[i]] : []));
  const items = [
    ...(posts.data ?? []).map((r) => toItem("post", { ...r, authorId: r.author_id, text: r.body, images: imagesFor(r.id) }, reported.has(r.id))),
    ...(groups.data ?? []).map((r) => toItem("group", { ...r, authorId: r.created_by ?? "", text: r.name }, reported.has(r.id))),
  ];
  return ok(items.sort(queueOrder));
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
