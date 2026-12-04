import "server-only";
import { cache } from "react";
import { AVATARS_BUCKET, publicUrl } from "@/server/db/storage";
import { fail, ok } from "@/server/http";
import { viewer } from "@/server/services/viewer.service";
import type { ApiResult } from "@/types/api";
import type { Me } from "@/types/me";

// The signed-in user for the Main layout: own summary, space (teen accounts get the
// minimal frame), whether create actions are open (is_verified, AC-M1-29) and the unread
// notification count (AC-M2-17). One RPC (me_summary, RLS applies) and React cache(), so
// the layout and pages share one call per request.

type Row = { id: string; handle: string; display_name: string; avatar_path: string | null;
  space: "main" | "teen"; verified: boolean; unread: number };

export const getMe = cache(async (): Promise<ApiResult<Me>> => {
  const who = await viewer();
  if (!who.ok) return who;
  const { db } = who.data;
  const { data, error } = await db.rpc("me_summary");
  if (error) throw new Error("me: summary failed");
  const row = data as Row | null;
  if (!row) return fail("UNAUTHENTICATED");
  return ok({
    id: row.id,
    handle: row.handle,
    displayName: row.display_name,
    avatarUrl: publicUrl(db, AVATARS_BUCKET, row.avatar_path),
    verified: row.verified,
    space: row.space,
    canCreate: row.verified,
    unreadNotifications: Number(row.unread) || 0,
  });
});
