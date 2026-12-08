import "server-only";
import { CONSENT_VERSIONS } from "@/config/consent-versions";
import { todayInUb } from "@/lib/age";
import { sourcesCopy } from "@/lib/i18n/copy/growth";
import { markVisit, parseRefSlug } from "@/lib/ref";
import { createSourceAudited, selectSources, type SourceRow } from "@/server/db/queries/growth";
import { getServerClient } from "@/server/db/server-client";
import { fail, ok } from "@/server/http";
import { requireStaff } from "@/server/services/admin-guard.service";
import { insertWaitlistEntry, recordSourceVisit } from "@/server/services/growth-anon.service";
import { checkLimit, rateLimited, subjects } from "@/server/services/rate-limit.service";
import type { SourceInput, WaitlistInput } from "@/server/validators/growth.schema";
import type { ApiResult } from "@/types/api";
import type { Empty } from "@/types/auth";

// Waitlist, sources and visit counting (spec features M1 Part 2, AC-M1-21, AC-M1-23..25,
// AC-M1-27). The waitlist answers the same for new and known emails.

export type AnonContext = { ip: string; ref: string | null | undefined };

export async function submitWaitlist(input: WaitlistInput, ctx: AnonContext): Promise<ApiResult<Empty>> {
  const limit = await checkLimit("waitlist", subjects.ip(ctx.ip));
  if (!limit.allowed) return rateLimited(limit);
  await insertWaitlistEntry({ email: input.email, ref_source: parseRefSlug(ctx.ref), consent_version: CONSENT_VERSIONS.waitlist });
  return ok({});
}

/** Admin only; insert and audit row in one transaction (DB create_source). */
export async function createSource(input: SourceInput): Promise<ApiResult<{ id: string }>> {
  const staff = await requireStaff("admin");
  if (!staff.ok) return staff;
  const db = await getServerClient();
  const { data, error } = await createSourceAudited(db, input.slug, input.label, input.kind);
  if (error?.code === "23505") return fail("CONFLICT", { fields: { slug: sourcesCopy.slugTaken } });
  if (error || typeof data !== "string") throw new Error("createSource failed");
  return ok({ id: data });
}

export async function listSources(): Promise<ApiResult<SourceRow[]>> {
  const staff = await requireStaff("admin");
  if (!staff.ok) return staff;
  return ok(await selectSources(await getServerClient()));
}

export type VisitResult = { counted: boolean; seenCookie: string };

/** Counts a visit once per browser per source per day (AC-M1-25); IP-limited against floods. */
export async function recordVisit(slug: string, seen: string | undefined, ip: string, now = new Date()): Promise<ApiResult<VisitResult>> {
  const mark = markVisit(seen, slug, todayInUb(now));
  if (!mark.count) return ok({ counted: false, seenCookie: mark.value });
  const limit = await checkLimit("visit", subjects.ip(ip));
  if (!limit.allowed) return rateLimited(limit);
  return ok({ counted: await recordSourceVisit(slug), seenCookie: mark.value });
}
