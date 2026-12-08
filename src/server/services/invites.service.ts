import "server-only";
import { getEnv } from "@/config/env";
import { invitesCopy } from "@/lib/i18n/copy/invites";
import { fail, ok } from "@/server/http";
import { viewer } from "@/server/services/viewer.service";
import type { ApiResult } from "@/types/api";
import { MAX_INVITES, type InviteLink, type InviteOverview } from "@/types/invites";

// Invite links (spec data 8, AC-M6-01, AC-M6-02). create_invite() checks verified, Main,
// active, not demo and the 5-link maximum in the DB; invite_stats returns only the caller's
// links with the joined count (demo and deleted accounts excluded). User's own client (RLS).

type StatRow = { id: string; code: string; created_at: string; joined: number | null };

export const inviteUrl = (code: string) => `${new URL(getEnv().SITE_URL).origin}/?ref=${encodeURIComponent(code)}`;

export function toLink(r: StatRow): InviteLink {
  return { id: r.id, code: r.code, url: inviteUrl(r.code), joined: Number(r.joined) || 0, createdAt: r.created_at };
}

export async function myInvites(): Promise<ApiResult<InviteOverview>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { data, error } = await who.data.db.from("invite_stats").select("id, code, created_at, joined").order("created_at");
  if (error) throw new Error("invites: select failed");
  const links = ((data ?? []) as StatRow[]).map(toLink);
  return ok({ links, max: MAX_INVITES, joinedTotal: links.reduce((n, l) => n + l.joined, 0) });
}

export function inviteDbFail(message: string | undefined): ApiResult<never> {
  if (message?.includes("invite_limit")) return fail("CONFLICT", { fields: { form: invitesCopy.limitReached } });
  if (message?.includes("not_verified")) return fail("NOT_VERIFIED", { fields: { form: invitesCopy.notVerified } });
  if (message?.includes("not_allowed")) return fail("FORBIDDEN", { fields: { form: invitesCopy.notAllowed } });
  return fail("INTERNAL");
}

export async function createInvite(): Promise<ApiResult<{ code: string; url: string }>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { data, error } = await who.data.db.rpc("create_invite");
  if (error) return inviteDbFail(error.message);
  const code = String(data);
  return ok({ code, url: inviteUrl(code) });
}
