// Throwaway confirmed users for destructive tests (deletion, anonymization).
import { randomUUID } from "node:crypto";
import { admin, anon, withToken, type Db } from "./admin";
import { CONSENTS } from "./users";

const PASSWORD = "Fresh-user-local-1!";

export type FreshUser = { id: string; email: string; db: Db };

/** Creates a confirmed Main user (age 30) and returns a client carrying its JWT. */
export async function freshUser(tag: string): Promise<FreshUser> {
  const email = `rls.${tag}.${randomUUID().slice(0, 8)}@example.test`;
  const { data, error } = await admin().auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { display_name: "Fresh user", birthdate: "1994-05-05", consents: CONSENTS },
  });
  if (error || !data.user) throw new Error(`freshUser failed: ${error?.message}`);
  const session = await anon().auth.signInWithPassword({ email, password: PASSWORD });
  if (!session.data.session) throw new Error(`freshUser sign-in failed: ${session.error?.message}`);
  return { id: data.user.id, email, db: withToken(session.data.session.access_token) };
}

/** Best-effort cleanup: auth user, tombstone profile and consents. */
export async function dropUser(id: string): Promise<void> {
  await admin().auth.admin.deleteUser(id).catch(() => undefined);
  await admin().from("profiles").delete().eq("id", id);
  await admin().from("consents").delete().eq("user_id", id);
}
