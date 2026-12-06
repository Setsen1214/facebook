import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as } from "./harness/as";
import { dropUser, type FreshUser } from "./harness/fresh";
import { dropAll, socialUser } from "./harness/social";
import { CONSENTS } from "./harness/users";

// invite_links, create_invite(), invite_stats (spec data 8, AC-M6-01, AC-M6-02, AC-M6-17):
// 5 links per verified user, the 6th fails; unverified and demo users get none; only the
// owner reads their links; joined counts registrations with the code, demo excluded.
let owner: FreshUser, other: FreshUser, unverified: FreshUser, demo: FreshUser;
const joiners: string[] = [];
const codes: string[] = [];

beforeAll(async () => {
  [owner, other, unverified, demo] = await Promise.all([
    socialUser("inv1"), socialUser("inv2"), socialUser("inv3", { verified: false }), socialUser("inv4"),
  ]);
  await admin().from("profiles").update({ is_demo: true }).eq("id", demo.id);
});
afterAll(async () => {
  for (const id of joiners) await dropUser(id);
  if (codes.length) await admin().from("sources").delete().in("slug", codes);
  await dropAll([owner, other, unverified, demo]);
});

async function joiner(ref: string): Promise<string> {
  const { data } = await admin().auth.admin.createUser({
    email: `rls.m6.join.${randomUUID().slice(0, 8)}@example.test`, password: "Join-local-1!x", email_confirm: true,
    user_metadata: { display_name: "Join", birthdate: "1991-01-01", consents: CONSENTS, ref_source: ref },
  });
  joiners.push(data.user!.id);
  return data.user!.id;
}

describe("create_invite", () => {
  it("a verified user creates 5 links; the 6th is rejected", async () => {
    for (let i = 0; i < 5; i++) {
      const r = await owner.db.rpc("create_invite");
      expect(r.error).toBeNull();
      expect(r.data).toMatch(/^invite-[a-z0-9]{10}$/);
      codes.push(r.data as string);
    }
    expect((await owner.db.rpc("create_invite")).error?.message).toContain("invite_limit");
    expect((await admin().from("sources").select("kind, owner_id").in("slug", codes)).data)
      .toEqual(codes.map(() => ({ kind: "invite", owner_id: owner.id })));
  });

  it("unverified and demo users cannot create any; anon cannot call it", async () => {
    expect((await unverified.db.rpc("create_invite")).error?.message).toContain("not_verified");
    expect((await demo.db.rpc("create_invite")).error?.message).toContain("not_allowed");
    expect((await (await as("anon")).rpc("create_invite")).error).not.toBeNull();
  });

  it("no direct insert, update or delete", async () => {
    const src = (await admin().from("invite_links").select("source_id").eq("owner_id", owner.id).limit(1).single()).data!;
    expect((await owner.db.from("invite_links").insert({ owner_id: owner.id, source_id: src.source_id, code: "invite-aaaaaaaaaa" })).error).not.toBeNull();
    await owner.db.from("invite_links").delete().eq("owner_id", owner.id);
    expect((await admin().from("invite_links").select("id").eq("owner_id", owner.id)).data).toHaveLength(5);
  });
});

describe("visibility and joined count", () => {
  it("only the owner reads their links and stats", async () => {
    expect((await owner.db.from("invite_links").select("code")).data).toHaveLength(5);
    expect((await other.db.from("invite_links").select("code").eq("owner_id", owner.id)).data).toEqual([]);
    expect((await other.db.from("invite_stats").select("code")).data).toEqual([]);
    expect((await (await as("anon")).from("invite_stats").select("code")).error).not.toBeNull();
  });

  it("joined counts registrations with the code and excludes demo accounts", async () => {
    const code = codes[0]!;
    await joiner(code);
    await joiner(code);
    const d = await joiner(code);
    await admin().from("profiles").update({ is_demo: true }).eq("id", d);
    const rows = (await owner.db.from("invite_stats").select("code, joined")).data ?? [];
    expect(rows.find((r) => r.code === code)?.joined).toBe(2);
    expect(rows.filter((r) => r.code !== code).every((r) => r.joined === 0)).toBe(true);
  });

  it("invite slugs set the ref cookie but are not listed publicly", async () => {
    expect((await (await as("anon")).rpc("is_active_source", { p_slug: codes[0]! })).data).toBe(true);
    expect((await (await as("anon")).from("sources_public").select("slug").in("slug", codes)).data).toEqual([]);
  });
});
