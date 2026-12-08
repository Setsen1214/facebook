import "server-only";
import { profileCopy as m } from "@/lib/i18n/copy/profile";
import { AVATARS_BUCKET, publicUrl } from "@/server/db/storage";
import { fail, ok } from "@/server/http";
import { viewer, type Viewer } from "@/server/services/viewer.service";
import type { ApiResult } from "@/types/api";
import type { Empty } from "@/types/auth";
import type { AuthorSummary } from "@/types/post";

// block / unblock / mute / unmute (spec features M2, AC-M2-15, AC-M2-16). A block removes
// follows both ways (DB trigger) and hides both users from each other. A mute is private:
// the muted user is not told and still sees the muter. Repeating an action is a no-op.

type Write = { error: { code?: string } | null };

function mapAdd({ error }: Write): ApiResult<Empty> {
  if (!error || error.code === "23505") return ok({});
  if (error.code === "23503") return fail("NOT_FOUND");
  return fail(error.code === "42501" ? "FORBIDDEN" : "INTERNAL");
}

const mapRemove = ({ error }: Write): ApiResult<Empty> => (error ? fail("INTERNAL") : ok({}));

async function run(userId: string, write: (v: Viewer) => PromiseLike<ApiResult<Empty>>, notSelf = true): Promise<ApiResult<Empty>> {
  const who = await viewer();
  if (!who.ok) return who;
  if (notSelf && userId === who.data.uid) return fail("VALIDATION", { fields: { userId: m.selfNotAllowed } });
  return write(who.data);
}

export const block = (userId: string) =>
  run(userId, ({ db, uid }) => db.from("blocks").insert({ blocker_id: uid, blocked_id: userId }).then(mapAdd));
export const unblock = (userId: string) =>
  run(userId, ({ db, uid }) => db.from("blocks").delete().eq("blocker_id", uid).eq("blocked_id", userId).then(mapRemove), false);
export const mute = (userId: string) =>
  run(userId, ({ db, uid }) => db.from("mutes").insert({ muter_id: uid, muted_id: userId }).then(mapAdd));
export const unmute = (userId: string) =>
  run(userId, ({ db, uid }) => db.from("mutes").delete().eq("muter_id", uid).eq("muted_id", userId).then(mapRemove), false);

/** The caller's own blocked or muted users for /settings/privacy (my_blocks / my_mutes). */
export async function listMine(kind: "blocks" | "mutes"): Promise<ApiResult<AuthorSummary[]>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { db } = who.data;
  const { data, error } = await (kind === "blocks" ? db.rpc("my_blocks") : db.rpc("my_mutes"));
  if (error) throw new Error("blocks: list failed");
  return ok((data ?? []).map((r) => ({
    id: r.user_id, handle: r.handle, displayName: r.display_name, avatarUrl: publicUrl(db, AVATARS_BUCKET, r.avatar_path), verified: false,
  })));
}
