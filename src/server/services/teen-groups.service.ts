import "server-only";
import { fail, ok } from "@/server/http";
import { teenViewer } from "@/server/services/teen-viewer.service";
import { teenDbFail } from "@/server/teen-errors";
import type { CreateTeenGroupInput } from "@/server/validators/teen-content.schema";
import type { ApiResult } from "@/types/api";
import type { TeenGroup } from "@/types/teen";

// Teen groups (spec data 7, AC-M5-09, AC-M5-12). Approved teens see active groups and their
// own pending ones; a new group is always pending until staff approve (pre-moderation).
// The creator becomes the owner (DB trigger). Joining needs an active group and the
// teen's group_join_allowed setting (RLS); anyone may leave.

type Ok = Record<string, never>;
type Row = { id: string; name: string; kind: string; description: string | null; status: string };
const COLUMNS = "id, name, kind, description, status";

const toGroup = (r: Row, member: boolean): TeenGroup => ({
  id: r.id, name: r.name, kind: r.kind as TeenGroup["kind"], description: r.description, status: r.status as TeenGroup["status"], member,
});

export async function listTeenGroups(): Promise<ApiResult<TeenGroup[]>> {
  const who = await teenViewer();
  if (!who.ok) return who;
  const { db, uid } = who.data;
  const { data, error } = await db.from("teen_groups").select(COLUMNS).in("status", ["active", "pending"]).order("created_at", { ascending: false }).limit(100);
  if (error) throw new Error("teen-groups: select failed");
  const { data: mine } = await db.from("teen_group_members").select("group_id").eq("user_id", uid);
  const member = new Set((mine ?? []).map((m) => m.group_id));
  return ok(((data ?? []) as Row[]).map((r) => toGroup(r, member.has(r.id))));
}

export async function teenGroup(groupId: string): Promise<ApiResult<TeenGroup>> {
  const who = await teenViewer();
  if (!who.ok) return who;
  const { data } = await who.data.db.from("teen_groups").select(COLUMNS).eq("id", groupId).maybeSingle();
  if (!data) return fail("NOT_FOUND");
  const { data: m } = await who.data.db.from("teen_group_members").select("group_id").eq("group_id", groupId).eq("user_id", who.data.uid).maybeSingle();
  return ok(toGroup(data as Row, Boolean(m)));
}

export async function createTeenGroup(input: CreateTeenGroupInput): Promise<ApiResult<TeenGroup>> {
  const who = await teenViewer("teen_group");
  if (!who.ok) return who;
  const { data, error } = await who.data.db.from("teen_groups")
    .insert({ name: input.name, kind: input.kind, description: input.description ?? null, created_by: who.data.uid }).select(COLUMNS).single();
  return error || !data ? teenDbFail(error) : ok(toGroup(data as Row, true));
}

export async function joinTeenGroup(groupId: string): Promise<ApiResult<Ok>> {
  const who = await teenViewer();
  if (!who.ok) return who;
  const { error } = await who.data.db.from("teen_group_members").insert({ group_id: groupId, user_id: who.data.uid });
  return error ? teenDbFail(error) : ok({});
}

export async function leaveTeenGroup(groupId: string): Promise<ApiResult<Ok>> {
  const who = await teenViewer();
  if (!who.ok) return who;
  const { error } = await who.data.db.from("teen_group_members").delete().eq("group_id", groupId).eq("user_id", who.data.uid);
  return error ? teenDbFail(error) : ok({});
}
