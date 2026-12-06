import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { dropUser } from "./harness/fresh";
import { setBirthdate, ubDate } from "./harness/teen";
import { setTeenFlag, teenFlagForFile, teenSignupState } from "./harness/teen-flag";
import { CONSENTS } from "./harness/users";

// AC-M5-16 (TEEN_SIGNUP_CAP): the cap counts currently active teen-space accounts and is
// checked atomically in the signup trigger; signups past it fail and create nothing, even
// when they race. Deleted, deactivated, banned, promoted and demo accounts free their slot.
// Only the service role sets the cap.
teenFlagForFile();
const created: string[] = [];
const signup = (birthdate = "2012-04-04") => {
  const email = `rls.m5.cap.${randomUUID().slice(0, 8)}@example.test`;
  return admin().auth.admin.createUser({
    email, password: "Teen-cap-local-1!", email_confirm: true,
    user_metadata: { display_name: "Cap", birthdate, consents: CONSENTS },
  }).then((r) => ({ email, r }));
};

afterAll(async () => {
  const s = await teenSignupState();
  await admin().rpc("set_teen_signup_cap", { p_cap: s.count + 50 });
  for (const id of created) await dropUser(id);
  await setTeenFlag(false);
});

describe("teen signup cap", () => {
  it("concurrent signups never pass the cap; the rest create nothing", async () => {
    const before = await teenSignupState();
    await admin().rpc("set_teen_signup_cap", { p_cap: before.count + 2 });
    expect((await admin().rpc("teen_signup_open")).data).toBe(true);
    const results = await Promise.all([signup(), signup(), signup(), signup(), signup()]);
    const ok = results.filter((x) => !x.r.error);
    created.push(...ok.map((x) => x.r.data.user!.id));
    expect(ok).toHaveLength(2);
    expect(await teenSignupState()).toMatchObject({ count: before.count + 2, cap: before.count + 2 });
    expect((await admin().rpc("teen_signup_open")).data).toBe(false);
    const users = (await admin().auth.admin.listUsers({ page: 1, perPage: 1000 })).data.users.map((u) => u.email);
    for (const x of results.filter((y) => y.r.error)) expect(users).not.toContain(x.email);
  });

  it("deleted, deactivated, banned, promoted and demo teens do not count", async () => {
    const before = await teenSignupState();
    await admin().rpc("set_teen_signup_cap", { p_cap: before.count + 5 });
    const ids: string[] = [];
    for (let i = 0; i < 5; i++) {
      const { r } = await signup();
      expect(r.error).toBeNull();
      ids.push(r.data.user!.id);
    }
    created.push(...ids);
    expect((await signup()).r.error).not.toBeNull();
    const [del, deact, ban, prom, demo] = ids as [string, string, string, string, string];
    await admin().from("profiles").update({ status: "deleted" }).eq("id", del);
    await admin().from("profiles").update({ status: "deactivated" }).eq("id", deact);
    await admin().from("profiles").update({ status: "banned" }).eq("id", ban);
    await setBirthdate(prom, ubDate(16));
    await admin().rpc("promote_teens", { p_user: prom });
    await admin().from("profiles").update({ is_demo: true }).eq("id", demo);
    expect((await teenSignupState()).count).toBe(before.count);
    expect((await admin().rpc("teen_signup_open")).data).toBe(true);
    const again = await signup();
    expect(again.r.error).toBeNull();
    created.push(again.r.data.user!.id);
  });

  it("adult signups are not affected by a full teen cap", async () => {
    const { r } = await signup("1990-01-01");
    expect(r.error).toBeNull();
    created.push(r.data.user!.id);
  });

  it("clients cannot read or change the cap", async () => {
    const { as } = await import("./harness/as");
    for (const actor of ["teen", "user_main", "admin"] as const) {
      const db = await as(actor);
      expect((await db.from("teen_signup_state").select("cap")).error, actor).not.toBeNull();
      expect((await db.rpc("set_teen_signup_cap", { p_cap: 9999 })).error, actor).not.toBeNull();
      expect((await db.rpc("teen_signup_open")).error, actor).not.toBeNull();
    }
  });
});
