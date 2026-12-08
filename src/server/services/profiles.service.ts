import "server-only";
import { profileCopy } from "@/lib/i18n/copy/profile";
import { selectVerified, toAuthor } from "@/server/db/queries/authors";
import { fail, ok } from "@/server/http";
import { viewer, type Db } from "@/server/services/viewer.service";
import type { UpdateProfileInput } from "@/server/validators/profile.schema";
import type { ApiResult } from "@/types/api";
import type { Profile, ProfileView } from "@/types/profile";

// Profiles (spec features M2 updateProfile, /u/[handle], AC-M2-01). The owner edits display
// name, bio, city and avatar (column grants + RLS); the handle is never written here. The
// avatar must be in the caller's own avatars folder.

const COLUMNS = "id, handle, display_name, avatar_path, bio, city, is_demo, created_at";

async function load(db: Db, column: "id" | "handle", value: string): Promise<Profile | null> {
  const { data, error } = await db.from("profiles").select(COLUMNS).eq(column, value).maybeSingle();
  if (error) throw new Error("profiles: select failed");
  if (!data) return null;
  const verified = await selectVerified(db, [data.id]);
  return { ...toAuthor(db, data, verified.has(data.id)), bio: data.bio, city: data.city, createdAt: data.created_at };
}

async function exists(query: PromiseLike<{ data: unknown[] | null; error: unknown }>): Promise<boolean> {
  const { data, error } = await query;
  if (error) throw new Error("profiles: relation select failed");
  return (data ?? []).length > 0;
}

export async function updateProfile(input: UpdateProfileInput): Promise<ApiResult<Profile>> {
  const v = await viewer();
  if (!v.ok) return v;
  const { db, uid } = v.data;
  if (input.avatarPath && !input.avatarPath.startsWith(`${uid}/`)) return fail("VALIDATION", { fields: { avatarPath: profileCopy.avatarInvalid } });
  const patch: { display_name: string; bio: string | null; city: string | null; avatar_path?: string | null } = {
    display_name: input.displayName,
    bio: input.bio,
    city: input.city,
  };
  if (input.avatarPath !== undefined) patch.avatar_path = input.avatarPath;
  const { data, error } = await db.from("profiles").update(patch).eq("id", uid).select("id").maybeSingle();
  if (error || !data) return fail("FORBIDDEN");
  const profile = await load(db, "id", uid);
  return profile ? ok(profile) : fail("NOT_FOUND");
}

/** A profile with the viewer's follow, mute and block relation; NOT_FOUND when hidden. */
export async function getProfileByHandle(handle: string): Promise<ApiResult<ProfileView>> {
  const v = await viewer();
  if (!v.ok) return v;
  const { db, uid } = v.data;
  const profile = await load(db, "handle", handle);
  if (!profile) return fail("NOT_FOUND");
  const id = profile.id;
  const [following, followsMe, muted, blockedByMe] = await Promise.all([
    exists(db.from("follows").select("followee_id").eq("follower_id", uid).eq("followee_id", id).limit(1)),
    exists(db.from("follows").select("follower_id").eq("follower_id", id).eq("followee_id", uid).limit(1)),
    exists(db.from("mutes").select("muted_id").eq("muter_id", uid).eq("muted_id", id).limit(1)),
    exists(db.from("blocks").select("blocked_id").eq("blocker_id", uid).eq("blocked_id", id).limit(1)),
  ]);
  return ok({ ...profile, isSelf: id === uid, following, followsMe, muted, blockedByMe });
}
