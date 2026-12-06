import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin, anon } from "./harness/admin";
import { as } from "./harness/as";
import { dropUser } from "./harness/fresh";
import { ensureTeenRoom, setTeenFlag } from "./harness/teen-flag";
import { CONSENTS } from "./harness/users";

// Review fix M5: the demo seed admits demo teens one by one through seed_allow_teen
// (service role only) while the teen_space flag stays off. Clients cannot use it, and
// real 13-15 signups stay closed.
const created: string[] = [];
const PASSWORD = "Seed-allow-local-1!";
const demo = () => `demo-rls${randomUUID().slice(0, 8)}@demo.invalid`;
const meta = { display_name: "Seed teen", birthdate: "2012-05-05", consents: CONSENTS };

async function createTeen(email: string) {
  const res = await admin().auth.admin.createUser({ email, password: PASSWORD, email_confirm: true, user_metadata: meta });
  if (res.data.user) created.push(res.data.user.id);
  return res;
}

beforeAll(async () => {
  await setTeenFlag(false);
  await ensureTeenRoom(2);
});
afterAll(async () => {
  for (const id of created) await dropUser(id);
});

describe("seed_allow_teen", () => {
  it("clients can neither call the RPC nor touch the table", async () => {
    for (const db of [anon(), await as("user_main"), await as("admin")]) {
      expect((await db.rpc("seed_allow_teen", { p_email: demo() })).error).not.toBeNull();
      expect((await db.from("seed_teen_allow" as "posts").select("*")).error).not.toBeNull();
    }
  });

  it("with the flag off, an allowed demo email gets in exactly once", async () => {
    const email = demo();
    expect((await createTeen(email)).error).not.toBeNull();
    expect((await admin().rpc("seed_allow_teen", { p_email: email })).error).toBeNull();
    const ok = await createTeen(email);
    expect(ok.error).toBeNull();
    const p = await admin().from("profiles").select("space").eq("id", ok.data.user!.id).single();
    expect(p.data?.space).toBe("teen");
    expect((await createTeen(demo())).error).not.toBeNull();
  });

  it("does not open real 13-15 signups while an entry exists", async () => {
    await admin().rpc("seed_allow_teen", { p_email: demo() });
    const real = await createTeen(`rls.seedreal.${randomUUID().slice(0, 8)}@example.test`);
    expect(real.error).not.toBeNull();
  });

  it("a public signup racing for an entry can never sign in (unconfirmable email)", async () => {
    const email = demo();
    await admin().rpc("seed_allow_teen", { p_email: email });
    const res = await anon().auth.signUp({ email, password: PASSWORD, options: { data: meta } });
    if (res.data.user) created.push(res.data.user.id);
    expect(res.data.session).toBeNull();
    expect((await anon().auth.signInWithPassword({ email, password: PASSWORD })).error).not.toBeNull();
  });
});
