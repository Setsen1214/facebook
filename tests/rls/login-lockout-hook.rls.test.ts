import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { admin, anon } from "./harness/admin";
import { dropUser } from "./harness/fresh";
import { CONSENTS } from "./harness/users";

// Launch fix H2: GoTrue's password_verification_attempt hook locks an account after 5 failed
// password checks in a 15-minute window, also for direct /auth/v1/token calls (no app code).
const PASSWORD = "Lockout-local-1!";
const made: string[] = [];

async function account(tag: string): Promise<{ id: string; email: string }> {
  const email = `rls.lock.${tag}.${randomUUID().slice(0, 8)}@example.test`;
  const { data, error } = await admin().auth.admin.createUser({
    email, password: PASSWORD, email_confirm: true,
    user_metadata: { display_name: "Lockout", birthdate: "1990-01-01", consents: CONSENTS },
  });
  if (error || !data.user) throw new Error(`account failed: ${error?.message}`);
  made.push(data.user.id);
  return { id: data.user.id, email };
}

const signIn = (email: string, password: string) => anon().auth.signInWithPassword({ email, password });

afterAll(async () => {
  for (const id of made) {
    await admin().from("rate_limits").delete().eq("key", `login_fail_user:${id}`);
    await dropUser(id);
  }
});

describe("login lockout hook", () => {
  it("blocks the correct password after 5 direct failures", async () => {
    const u = await account("block");
    for (let i = 0; i < 5; i += 1) expect((await signIn(u.email, "wrong-password-1")).data.session).toBeNull();
    const locked = await signIn(u.email, PASSWORD);
    expect(locked.data.session).toBeNull();
    expect(locked.error?.message).toContain("too_many_login_attempts");
  });

  it("lets the owner in after fewer than 5 failures and clears the count", async () => {
    const u = await account("clear");
    for (let i = 0; i < 4; i += 1) await signIn(u.email, "wrong-password-1");
    expect((await signIn(u.email, PASSWORD)).data.session).not.toBeNull();
    const { data } = await admin().from("rate_limits").select("count").eq("key", `login_fail_user:${u.id}`);
    expect(data).toEqual([]);
  });

  it("is callable only by the auth service", async () => {
    const r = await anon().rpc("hook_password_verification_attempt" as never, { event: { user_id: made[0], valid: true } } as never);
    expect(r.error).not.toBeNull();
  });
});
