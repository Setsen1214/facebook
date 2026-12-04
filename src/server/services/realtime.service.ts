import "server-only";
import { fail, ok } from "@/server/http";
import { viewer } from "@/server/services/viewer.service";
import type { ApiResult } from "@/types/api";

// Realtime auth for the browser (AC-M2-17, AC-M2-23). The auth cookies are HttpOnly, so
// the browser asks for the caller's own access token to subscribe with; Realtime then
// applies RLS (own notifications, own conversations only). getClaims() in viewer()
// validates the JWT first. The token is never logged.

export type RealtimeAuth = { uid: string; token: string; expiresAt: number };

export async function realtimeAuth(): Promise<ApiResult<RealtimeAuth>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { data } = await who.data.db.auth.getSession();
  const token = data.session?.access_token;
  if (!token) return fail("UNAUTHENTICATED");
  return ok({ uid: who.data.uid, token, expiresAt: data.session?.expires_at ?? 0 });
}
