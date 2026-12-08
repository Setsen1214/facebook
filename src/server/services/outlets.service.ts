import "server-only";
import { randomBytes } from "node:crypto";
import { newsFormsCopy } from "@/lib/i18n/copy/news-forms";
import { outletSlug } from "@/lib/slug";
import { OUTLET_COLUMNS, toOutlet, type OutletRow } from "@/server/db/queries/news";
import { fail, ok } from "@/server/http";
import { verifiedViewer, viewer, type Db } from "@/server/services/viewer.service";
import type { ApplyOutletInput } from "@/server/validators/news.schema";
import type { ApiResult } from "@/types/api";
import type { Empty } from "@/types/auth";
import type { Outlet } from "@/types/news";
import { CONSENT_VERSIONS } from "@/config/consent-versions";

// Outlets (spec features M4 applyOutlet, followOutlet, unfollowOutlet; AC-M4-01, AC-M4-05).
// Apply: verified user, rate limited, through apply_outlet() (consent row, own certificate
// in outlet-docs, one pending application). Follows: own rows, approved outlets only.
const applyErrors = (): Record<string, ApiResult<never>> => ({
  "23505": fail("CONFLICT", { fields: { name: newsFormsCopy.errors.pendingExists } }),
  "22023": fail("VALIDATION", { fields: { certPath: newsFormsCopy.errors.certRequired } }),
  "42501": fail("FORBIDDEN"),
});

export async function applyOutlet(input: ApplyOutletInput): Promise<ApiResult<{ id: string }>> {
  const who = await verifiedViewer("outlet_apply");
  if (!who.ok) return who;
  const slug = outletSlug(input.name, randomBytes(3).toString("hex"));
  const { error } = await who.data.db.rpc("apply_outlet", {
    p_id: input.id, p_name: input.name, p_slug: slug, p_description: input.description,
    p_cert_path: input.certPath, p_consent_version: CONSENT_VERSIONS.outlet_application,
  });
  if (!error) return ok({ id: input.id });
  const mapped = applyErrors()[error.code ?? ""];
  if (!mapped) throw new Error("outlets: apply failed");
  return mapped;
}

async function followedIds(db: Db) {
  const { data, error } = await db.from("outlet_follows").select("outlet_id");
  if (error) throw new Error("outlets: follows failed");
  return new Set((data ?? []).map((r) => r.outlet_id));
}

/** Approved outlets by name, with the caller's follow state. */
export async function listOutlets(): Promise<ApiResult<Outlet[]>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { db } = who.data;
  const { data, error } = await db.from("outlets").select(OUTLET_COLUMNS).eq("status", "approved").order("name").limit(200);
  if (error) throw new Error("outlets: list failed");
  const follows = await followedIds(db);
  return ok(((data ?? []) as OutletRow[]).map((r) => toOutlet(r, follows.has(r.id))));
}

/** One outlet by slug (approved, or the caller's own application); NOT_FOUND otherwise. */
export async function getOutletBySlug(slug: string): Promise<ApiResult<Outlet>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { db } = who.data;
  const { data, error } = await db.from("outlets").select(OUTLET_COLUMNS).eq("slug", slug).maybeSingle();
  if (error) throw new Error("outlets: select failed");
  if (!data) return fail("NOT_FOUND");
  return ok(toOutlet(data as OutletRow, (await followedIds(db)).has(data.id)));
}

/** Approved outlets the caller may publish in (member, verified). */
export async function myWritableOutlets(): Promise<ApiResult<{ outlets: Outlet[]; pending: boolean }>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { db, uid } = who.data;
  const [members, pending] = await Promise.all([
    db.from("outlet_members").select("outlet_id").eq("user_id", uid),
    db.from("outlets").select("id").eq("applicant_id", uid).eq("status", "pending"),
  ]);
  if (members.error || pending.error) throw new Error("outlets: membership failed");
  const ids = (members.data ?? []).map((m) => m.outlet_id);
  const { data, error } = ids.length
    ? await db.from("outlets").select(OUTLET_COLUMNS).in("id", ids).eq("status", "approved").order("name")
    : { data: [], error: null };
  if (error) throw new Error("outlets: writable failed");
  return ok({ outlets: ((data ?? []) as OutletRow[]).map((r) => toOutlet(r, false)), pending: (pending.data ?? []).length > 0 });
}

export async function followOutlet(outletId: string): Promise<ApiResult<Empty>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { error } = await who.data.db.from("outlet_follows").insert({ user_id: who.data.uid, outlet_id: outletId });
  if (!error || error.code === "23505") return ok({});
  if (error.code === "42501") return fail("NOT_FOUND");
  throw new Error("outlets: follow failed");
}

export async function unfollowOutlet(outletId: string): Promise<ApiResult<Empty>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { error } = await who.data.db.from("outlet_follows").delete().eq("outlet_id", outletId).eq("user_id", who.data.uid);
  if (error) throw new Error("outlets: unfollow failed");
  return ok({});
}
