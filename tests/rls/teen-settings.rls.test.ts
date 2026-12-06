import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import type { FreshUser } from "./harness/fresh";
import { dropAll, socialUser } from "./harness/social";
import { approvedTeen } from "./harness/teen";
import { teenFlagForFile } from "./harness/teen-flag";

// AC-M5-14: the parent changes any setting, the teen may only tighten; read by the teen,
// linked parents and staff only; no direct writes.
teenFlagForFile();
let teen: FreshUser, parent: FreshUser, other: FreshUser, adult: FreshUser;
const settings = (u: FreshUser, p: Record<string, boolean>) => u.db.rpc("update_teen_settings", { p_teen: teen.id, ...p });

beforeAll(async () => {
  ({ teen, parent } = await approvedTeen("tsme"));
  ({ teen: other } = await approvedTeen("tsot"));
  adult = await socialUser("tsad");
});
afterAll(() => dropAll([teen, parent, other, adult]));

describe("teen_settings", () => {
  it("the teen and the linked parent read it; another teen and an adult do not", async () => {
    const q = (u: FreshUser) => u.db.from("teen_settings").select("teen_id").eq("teen_id", teen.id);
    expect((await q(teen)).data).toHaveLength(1);
    expect((await q(parent)).data).toHaveLength(1);
    expect((await q(other)).data).toEqual([]);
    expect((await q(adult)).data).toEqual([]);
  });

  it("no direct update for anyone", async () => {
    for (const u of [teen, parent]) {
      expect((await u.db.from("teen_settings").update({ dm_allowed: false }).eq("teen_id", teen.id)).error?.code).toBe("42501");
    }
  });

  it("the teen tightens but cannot loosen", async () => {
    expect((await settings(teen, { p_dm: false })).error).toBeNull();
    expect((await settings(teen, { p_dm: true })).error?.message).toContain("only_tighten");
  });

  it("the parent loosens again", async () => {
    expect((await settings(parent, { p_dm: true, p_group_join: false })).error).toBeNull();
    const row = (await admin().from("teen_settings").select("dm_allowed, group_join_allowed, updated_by").eq("teen_id", teen.id).single()).data;
    expect(row).toEqual({ dm_allowed: true, group_join_allowed: false, updated_by: parent.id });
  });

  it("an unlinked adult or another teen cannot change it", async () => {
    expect((await settings(adult, { p_dm: false })).error?.message).toContain("not_allowed");
    expect((await settings(other, { p_dm: false })).error?.message).toContain("not_allowed");
  });
});
