// M2 social fixtures: throwaway Main users (verified or not, any age), posts, cleanup.
import { randomUUID } from "node:crypto";
import { admin, anon, withToken } from "./admin";
import { dropUser, type FreshUser } from "./fresh";
import { CONSENTS, markVerified } from "./users";

const PASSWORD = "Social-user-local-1!";

export type SocialOpts = { verified?: boolean; birthdate?: string };

/** Confirmed user (default: verified Main adult) with a client carrying its JWT. */
export async function socialUser(tag: string, opts: SocialOpts = {}): Promise<FreshUser> {
  const email = `rls.m2.${tag}.${randomUUID().slice(0, 8)}@example.test`;
  const { data, error } = await admin().auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { display_name: `M2 ${tag}`, birthdate: opts.birthdate ?? "1993-02-02", consents: CONSENTS },
  });
  if (error || !data.user) throw new Error(`socialUser failed: ${error?.message}`);
  if (opts.verified ?? true) await markVerified(data.user.id);
  const session = await anon().auth.signInWithPassword({ email, password: PASSWORD });
  if (!session.data.session) throw new Error(`socialUser sign-in failed: ${session.error?.message}`);
  return { id: data.user.id, email, db: withToken(session.data.session.access_token) };
}

/** Several verified adults at once. */
export async function socialUsers<const T extends readonly string[]>(
  ...tags: T
): Promise<{ [K in keyof T]: FreshUser }> {
  return (await Promise.all(tags.map((t) => socialUser(t)))) as { [K in keyof T]: FreshUser };
}

/** Inserts a post as the user and returns its id (throws on RLS denial). */
export async function postAs(u: FreshUser, body: string, extra: Record<string, unknown> = {}): Promise<string> {
  const { data, error } = await u.db.from("posts").insert({ author_id: u.id, body, ...extra }).select("id").single();
  if (error || !data) throw new Error(`post failed: ${error?.message}`);
  return data.id;
}

/** Service-role insert of a post with a fixed created_at (feed ordering fixtures). */
export async function seedPost(authorId: string, body: string, createdAt: string): Promise<string> {
  const { data, error } = await admin().from("posts").insert({ author_id: authorId, body, created_at: createdAt }).select("id").single();
  if (error || !data) throw new Error(`seed post failed: ${error?.message}`);
  return data.id;
}

export async function block(u: FreshUser, otherId: string): Promise<void> {
  const { error } = await u.db.from("blocks").insert({ blocker_id: u.id, blocked_id: otherId });
  if (error) throw new Error(`block failed: ${error.message}`);
}

export async function follow(u: FreshUser, otherId: string): Promise<void> {
  const { error } = await u.db.from("follows").insert({ follower_id: u.id, followee_id: otherId });
  if (error) throw new Error(`follow failed: ${error.message}`);
}

/** Drops users; profile cascades remove their posts, comments, follows and messages. */
export async function dropAll(users: (FreshUser | undefined)[]): Promise<void> {
  for (const u of users) if (u) await dropUser(u.id);
}

export const ids = <T extends { id: string }>(rows: T[] | null | undefined) => (rows ?? []).map((r) => r.id);
