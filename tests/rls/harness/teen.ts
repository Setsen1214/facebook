// M5 teen fixtures: teen-space users (flag must be on: see teenFlagForFile), linked parents,
// friendships and groups written with the service role, and a sha256 helper matching the
// parent-link recipe (hex of the trimmed lower-case value).
import { createHash, randomUUID } from "node:crypto";
import { admin, anon, sql, withToken } from "./admin";
import type { FreshUser } from "./fresh";
import { socialUser } from "./social";
import { ensureTeenRoom } from "./teen-flag";
import { CONSENTS } from "./users";

export const TEEN_PASSWORD = "Teen-user-local-1!";
export const TEEN_BIRTHDATE = "2012-03-03";

export const sha256 = (v: string) => createHash("sha256").update(v.trim().toLowerCase()).digest("hex");

async function createTeenAuth(tag: string, birthdate: string) {
  await ensureTeenRoom();
  const email = `rls.m5.${tag}.${randomUUID().slice(0, 8)}@example.test`;
  const { data, error } = await admin().auth.admin.createUser({
    email, password: TEEN_PASSWORD, email_confirm: true,
    user_metadata: { display_name: `Teen ${tag}`, birthdate, consents: CONSENTS },
  });
  if (error || !data.user) throw new Error(`teen user failed: ${error?.message}`);
  return { id: data.user.id, email };
}

/** Confirmed 13-15 user (teen space) with a client carrying its JWT. Not yet approved. */
export async function teenUser(tag: string, birthdate = TEEN_BIRTHDATE): Promise<FreshUser> {
  const { id, email } = await createTeenAuth(tag, birthdate);
  const session = await anon().auth.signInWithPassword({ email, password: TEEN_PASSWORD });
  if (!session.data.session) throw new Error(`teen sign-in failed: ${session.error?.message}`);
  return { id, email, db: withToken(session.data.session.access_token) };
}

/** Teen auth user without a session (fixtures that only need the row). */
export async function bareTeen(tag: string): Promise<string> {
  return (await createTeenAuth(tag, TEEN_BIRTHDATE)).id;
}

/** Verified Main adult (parent candidate). */
export const parentUser = (tag: string) => socialUser(tag, { birthdate: "1982-07-07" });

/** Approved link written with the service role; the teen becomes approved. */
export async function linkApproved(teenId: string, parentId: string): Promise<string> {
  const { data, error } = await admin().from("parent_links").insert({
    teen_id: teenId, parent_id: parentId, status: "approved", birthdate_attested: true,
    approved_at: new Date().toISOString(), decided_at: new Date().toISOString(),
  }).select("id").single();
  if (error || !data) throw new Error(`link failed: ${error?.message}`);
  await admin().from("teen_profiles").update({ approved_at: new Date().toISOString() }).eq("user_id", teenId);
  return data.id;
}

/** Approved teen with its own linked parent. */
export async function approvedTeen(tag: string): Promise<{ teen: FreshUser; parent: FreshUser }> {
  const [teen, parent] = await Promise.all([teenUser(tag), parentUser(`${tag}p`)]);
  await linkApproved(teen.id, parent.id);
  return { teen, parent };
}

/** Several approved teens sharing one parent. */
export async function approvedTeens(tag: string, n: number): Promise<{ teens: FreshUser[]; parent: FreshUser }> {
  const parent = await parentUser(`${tag}p`);
  const teens: FreshUser[] = [];
  for (let i = 0; i < n; i++) teens.push(await teenUser(`${tag}${i}`));
  for (const t of teens) await linkApproved(t.id, parent.id);
  return { teens, parent };
}

export async function befriend(a: string, b: string, status = "accepted"): Promise<string> {
  const [lo, hi] = a < b ? [a, b] : [b, a];
  const { data, error } = await admin().from("teen_friendships")
    .insert({ user_lo: lo, user_hi: hi, requested_by: a, status }).select("id").single();
  if (error || !data) throw new Error(`befriend failed: ${error?.message}`);
  return data.id;
}

/** Group made by `creator` (owner row by trigger) plus extra members. */
export async function teenGroup(creator: string, members: string[] = [], status = "active"): Promise<string> {
  const { data, error } = await admin().from("teen_groups")
    .insert({ name: "Шатрын бүлэг", kind: "hobby", created_by: creator, status }).select("id").single();
  if (error || !data) throw new Error(`group failed: ${error?.message}`);
  if (members.length) await admin().from("teen_group_members").insert(members.map((user_id) => ({ group_id: data.id, user_id })));
  return data.id;
}

export async function teenPost(u: FreshUser, extra: Record<string, unknown> = {}): Promise<{ id: string; status: string }> {
  const { data, error } = await u.db.from("teen_posts")
    .insert({ author_id: u.id, kind: "hobby", body: "Өнөөдөр шатар тоглосон", ...extra }).select("id, status").single();
  if (error || !data) throw new Error(`teen post failed: ${error?.message}`);
  return data;
}

export const handleOf = async (id: string) =>
  (await admin().from("teen_profiles").select("handle_code").eq("user_id", id).single()).data!.handle_code;

/** Rewrites a birthdate past the immutability trigger (promotion boundary tests only). */
export async function setBirthdate(userId: string, date: string): Promise<void> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^[0-9a-f-]{36}$/.test(userId)) throw new Error("bad input");
  await sql(`set session_replication_role = replica;
    update public.profile_private set birthdate = '${date}' where user_id = '${userId}';
    set session_replication_role = origin;`);
}

/** Asia/Ulaanbaatar today minus whole years, plus days, as YYYY-MM-DD. */
export function ubDate(yearsAgo: number, plusDays = 0): string {
  const [y = 0, m = 1, d = 1] = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ulaanbaatar" }).format(new Date()).split("-").map(Number);
  return new Date(Date.UTC(y - yearsAgo, m - 1, d + plusDays)).toISOString().slice(0, 10);
}
