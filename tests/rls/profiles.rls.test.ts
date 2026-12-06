import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as } from "./harness/as";
import { ensureAllUsers, ensureUser, type Persona } from "./harness/users";

// profiles RLS (spec data 3, AC-M1-13, AC-X-01).
const ids = {} as Record<Persona, string>;

async function visibleIds(actor: Persona | "anon") {
  // Filter by the persona ids: an unfiltered select stops at PostgREST's 1000-row page.
  const { data, error } = await (await as(actor)).from("profiles").select("id").in("id", Object.values(ids));
  return { ids: (data ?? []).map((r) => r.id), error };
}

async function setStatus(persona: Persona, status: string) {
  const { error } = await admin().from("profiles").update({ status }).eq("id", ids[persona]);
  expect(error).toBeNull();
}

beforeAll(async () => {
  for (const u of await ensureAllUsers()) ids[u.persona] = u.id;
  await setStatus("parent", "active");
});

afterAll(async () => {
  await setStatus("parent", "active");
});

describe("profiles select", () => {
  it("signup trigger sets space by age", async () => {
    const { data } = await admin().from("profiles").select("id, space").in("id", [ids.user_main, ids.teen]);
    const space = Object.fromEntries((data ?? []).map((r) => [r.id, r.space]));
    expect(space[ids.user_main]).toBe("main");
    expect(space[ids.teen]).toBe("teen");
  });

  it("a Main user sees own and other Main profiles, not teen profiles", async () => {
    const { ids: seen } = await visibleIds("user_main");
    expect(seen).toEqual(expect.arrayContaining([ids.user_main, ids.user_main_verified, ids.parent]));
    expect(seen).not.toContain(ids.teen);
  });

  it("a teen sees only their own profile", async () => {
    const { ids: seen } = await visibleIds("teen");
    expect(seen).toEqual([ids.teen]);
  });

  it("staff see teen profiles", async () => {
    expect((await visibleIds("moderator")).ids).toContain(ids.teen);
    expect((await visibleIds("admin")).ids).toContain(ids.teen);
  });

  it("hides banned and deactivated Main profiles from other users, not from the owner", async () => {
    for (const status of ["banned", "deactivated"]) {
      await setStatus("parent", status);
      expect((await visibleIds("user_main")).ids).not.toContain(ids.parent);
      expect((await visibleIds("parent")).ids).toContain(ids.parent);
      expect((await visibleIds("moderator")).ids).toContain(ids.parent);
    }
    await setStatus("parent", "active");
  });

  it("anon has no access", async () => {
    expect((await visibleIds("anon")).error?.code).toBe("42501");
  });
});

describe("profiles writes", () => {
  it("owner updates display_name, bio and city", async () => {
    const db = await as("user_main");
    const { data, error } = await db
      .from("profiles")
      .update({ display_name: "RLS user_main", bio: "сайн уу", city: "УБ" })
      .eq("id", ids.user_main)
      .select("bio");
    expect(error).toBeNull();
    expect(data?.[0]?.bio).toBe("сайн уу");
  });

  for (const column of ["space", "status", "handle", "is_demo"] as const) {
    it(`owner cannot update ${column}`, async () => {
      const patch = { space: { space: "teen" }, status: { status: "active" }, handle: { handle: "hacker" }, is_demo: { is_demo: true } }[column];
      const { error } = await (await as("user_main")).from("profiles").update(patch).eq("id", ids.user_main);
      expect(error?.code).toBe("42501");
    });
  }

  it("a user cannot update another profile", async () => {
    const db = await as("user_main");
    const { data } = await db.from("profiles").update({ bio: "x" }).eq("id", ids.parent).select("id");
    expect(data).toEqual([]);
  });

  it("insert and delete are denied", async () => {
    const db = await as("user_main");
    const me = await ensureUser("user_main");
    const ins = await db.from("profiles").insert({ id: me.id, handle: "dup_x", display_name: "xx", space: "main" });
    expect(ins.error?.code).toBe("42501");
    const del = await db.from("profiles").delete().eq("id", me.id);
    expect(del.error?.code).toBe("42501");
  });
});
