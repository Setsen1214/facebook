import "server-only";
import { fail, ok } from "@/server/http";
import { viewer, type Db } from "@/server/services/viewer.service";
import { teenDbFail } from "@/server/teen-errors";
import type { UpdateTeenProfileInput } from "@/server/validators/teen.schema";
import type { ApiResult } from "@/types/api";
import type { TeenProfile } from "@/types/teen";

// Teen profile (spec data 7 teen_profiles, AC-M5-08). Only display name, avatar, hobbies
// and the handle code exist; no bio, city, school, phone or birthdate. Others read a
// profile only when RLS allows (accepted friend, shared group, staff). The handle code is
// returned for the caller's own profile only.

const COLUMNS = "user_id, display_name, avatar_path, hobbies, handle_code, approved_at";
type Row = { user_id: string; display_name: string; avatar_path: string | null; hobbies: string[]; handle_code: string; approved_at: string | null };

export function toTeenProfile(r: Row, self: boolean): TeenProfile {
  return {
    userId: r.user_id,
    displayName: r.display_name,
    avatarPath: r.avatar_path,
    hobbies: r.hobbies ?? [],
    handleCode: self ? r.handle_code : null,
    approved: r.approved_at !== null,
  };
}

async function selectProfile(db: Db, userId: string): Promise<Row | null> {
  const { data, error } = await db.from("teen_profiles").select(COLUMNS).eq("user_id", userId).maybeSingle();
  if (error) throw new Error("teen-profile: select failed");
  return data as Row | null;
}

/** The caller's own teen profile; NOT_FOUND for Main accounts or when the flag is off. */
export async function myTeenProfile(): Promise<ApiResult<TeenProfile>> {
  const who = await viewer();
  if (!who.ok) return who;
  const row = await selectProfile(who.data.db, who.data.uid);
  return row ? ok(toTeenProfile(row, true)) : fail("NOT_FOUND");
}

/** Another teen's profile, when RLS lets the caller see it. */
export async function teenProfile(userId: string): Promise<ApiResult<TeenProfile>> {
  const who = await viewer();
  if (!who.ok) return who;
  const row = await selectProfile(who.data.db, userId);
  return row ? ok(toTeenProfile(row, row.user_id === who.data.uid)) : fail("NOT_FOUND");
}

export async function updateTeenProfile(input: UpdateTeenProfileInput): Promise<ApiResult<TeenProfile>> {
  const who = await viewer();
  if (!who.ok) return who;
  const patch: { display_name: string; hobbies: string[]; avatar_path?: string } = { display_name: input.displayName, hobbies: input.hobbies };
  if (input.avatarPath) {
    if (!input.avatarPath.startsWith(`${who.data.uid}/`)) return fail("FORBIDDEN");
    patch.avatar_path = input.avatarPath;
  }
  const { data, error } = await who.data.db.from("teen_profiles").update(patch).eq("user_id", who.data.uid).select(COLUMNS).maybeSingle();
  if (error) return teenDbFail(error);
  return data ? ok(toTeenProfile(data as Row, true)) : fail("NOT_FOUND");
}
