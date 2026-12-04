import { beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as } from "./harness/as";
import { ensureAllUsers, type Persona } from "./harness/users";

// profile_private RLS and profile_private_staff view (spec data 3, AC-X-01).
const ids = {} as Record<Persona, string>;

beforeAll(async () => {
  for (const u of await ensureAllUsers()) ids[u.persona] = u.id;
});

describe("profile_private", () => {
  it("owner reads own row including birthdate", async () => {
    const { data, error } = await (await as("user_main")).from("profile_private").select("user_id, birthdate");
    expect(error).toBeNull();
    expect(data).toEqual([{ user_id: ids.user_main, birthdate: "1995-04-10" }]);
  });

  it("other users and staff read no other rows from the table", async () => {
    for (const actor of ["user_main", "moderator", "admin"] as const) {
      const { data } = await (await as(actor)).from("profile_private").select("user_id");
      expect(data?.map((r) => r.user_id)).toEqual([ids[actor]]);
    }
  });

  it("anon has no access", async () => {
    const { error } = await (await as("anon")).from("profile_private").select("user_id");
    expect(error?.code).toBe("42501");
  });

  it("owner cannot insert, update or delete", async () => {
    const db = await as("user_main");
    const upd = await db.from("profile_private").update({ birthdate: "2000-01-01" }).eq("user_id", ids.user_main);
    expect(upd.error?.code).toBe("42501");
    const upd2 = await db.from("profile_private").update({ last_login_at: new Date().toISOString() }).eq("user_id", ids.user_main);
    expect(upd2.error?.code).toBe("42501");
    const ins = await db.from("profile_private").insert({ user_id: ids.user_main, birthdate: "2000-01-01" });
    expect(ins.error?.code).toBe("42501");
    const del = await db.from("profile_private").delete().eq("user_id", ids.user_main);
    expect(del.error?.code).toBe("42501");
  });

  it("birthdate is immutable even for the service role", async () => {
    const { error } = await admin().from("profile_private").update({ birthdate: "2000-01-01" }).eq("user_id", ids.user_main);
    expect(error?.message).toContain("birthdate_immutable");
  });

  it("touch_login sets last_login_at for the caller only", async () => {
    const { error } = await (await as("parent")).rpc("touch_login");
    expect(error).toBeNull();
    const { data } = await admin().from("profile_private").select("last_login_at").eq("user_id", ids.parent).single();
    expect(data?.last_login_at).not.toBeNull();
  });
});

describe("profile_private_staff view", () => {
  it("is empty for a normal user", async () => {
    const { data } = await (await as("user_main")).from("profile_private_staff").select("user_id");
    expect(data).toEqual([]);
  });

  it("moderator sees rows without birthdate", async () => {
    const { data } = await (await as("moderator")).from("profile_private_staff").select("user_id, birthdate");
    const row = data?.find((r) => r.user_id === ids.user_main);
    expect(row).toBeDefined();
    expect(row?.birthdate).toBeNull();
  });

  it("admin sees birthdate", async () => {
    const { data } = await (await as("admin")).from("profile_private_staff").select("user_id, birthdate");
    expect(data?.find((r) => r.user_id === ids.user_main)?.birthdate).toBe("1995-04-10");
  });

  it("anon has no access", async () => {
    const { error } = await (await as("anon")).from("profile_private_staff").select("user_id");
    expect(error?.code).toBe("42501");
  });
});
