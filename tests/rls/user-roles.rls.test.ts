import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { admin, anon, stack, withToken } from "./harness/admin";
import { as, tokenFor } from "./harness/as";
import { CONSENTS, emailOf, ensureAllUsers, TEST_PASSWORD, type Persona } from "./harness/users";

// user_roles RLS and has_role/is_staff (spec data 1 and 3, AC-M1-13).
const ids = {} as Record<Persona, string>;

beforeAll(async () => {
  for (const u of await ensureAllUsers()) ids[u.persona] = u.id;
});

describe("user_roles select", () => {
  it("a user sees only their own row", async () => {
    const { data } = await (await as("user_main")).from("user_roles").select("user_id, role");
    expect(data).toEqual([{ user_id: ids.user_main, role: "user" }]);
  });

  it("staff see every row", async () => {
    const { data } = await (await as("moderator")).from("user_roles").select("user_id");
    expect(data?.map((r) => r.user_id)).toEqual(expect.arrayContaining(Object.values(ids)));
  });

  it("anon has no access", async () => {
    const { error } = await (await as("anon")).from("user_roles").select("user_id");
    expect(error?.code).toBe("42501");
  });
});

describe("user_roles writes", () => {
  for (const actor of ["user_main", "moderator", "admin"] as const) {
    it(`${actor} cannot insert, update or delete roles`, async () => {
      const db = await as(actor);
      const upd = await db.from("user_roles").update({ role: "admin" }).eq("user_id", ids[actor]);
      expect(upd.error?.code).toBe("42501");
      const ins = await db.from("user_roles").insert({ user_id: randomUUID(), role: "admin" });
      expect(ins.error?.code).toBe("42501");
      const del = await db.from("user_roles").delete().eq("user_id", ids.user_main);
      expect(del.error?.code).toBe("42501");
    });
  }
});

describe("has_role / is_staff", () => {
  const cases: [Persona, boolean, boolean, boolean][] = [
    ["user_main", false, false, false],
    ["moderator", true, false, true],
    ["admin", true, true, true],
  ];
  for (const [persona, mod, adm, staff] of cases) {
    it(`${persona}: moderator=${mod} admin=${adm} staff=${staff}`, async () => {
      const db = await as(persona);
      expect((await db.rpc("has_role", { r: "moderator" })).data).toBe(mod);
      expect((await db.rpc("has_role", { r: "admin" })).data).toBe(adm);
      expect((await db.rpc("is_staff")).data).toBe(staff);
    });
  }

  it("a role in signup metadata is ignored", async () => {
    const email = `rls.meta-role.${randomUUID().slice(0, 8)}@example.test`;
    const { data, error } = await admin().auth.admin.createUser({
      email,
      password: "Meta-role-local-1!",
      email_confirm: true,
      user_metadata: { display_name: "Meta role", birthdate: "1990-01-01", consents: CONSENTS, role: "admin" },
    });
    expect(error).toBeNull();
    const id = data.user!.id;
    const row = await admin().from("user_roles").select("role").eq("user_id", id).single();
    expect(row.data?.role).toBe("user");
    await admin().auth.admin.deleteUser(id);
    await admin().from("profiles").delete().eq("id", id);
    await admin().from("consents").delete().eq("user_id", id);
  });

  it("a user setting role in their own metadata gains nothing", async () => {
    const { url, anonKey } = stack();
    const res = await fetch(`${url}/auth/v1/user`, {
      method: "PUT",
      headers: { apikey: anonKey, authorization: `Bearer ${await tokenFor("user_main")}`, "content-type": "application/json" },
      body: JSON.stringify({ data: { role: "admin" } }),
    });
    expect(res.status).toBe(200);
    const fresh = anon();
    const login = await fresh.auth.signInWithPassword({ email: emailOf("user_main"), password: TEST_PASSWORD });
    expect(login.data.user?.user_metadata.role).toBe("admin");
    const db = withToken(login.data.session!.access_token);
    expect((await db.rpc("has_role", { r: "admin" })).data).toBe(false);
    expect((await db.rpc("is_staff")).data).toBe(false);
    await admin().auth.admin.updateUserById(ids.user_main, { user_metadata: { role: null } });
  });
});
