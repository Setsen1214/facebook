import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import type { FreshUser } from "./harness/fresh";
import { dropAll } from "./harness/social";
import { approvedTeen, befriend, setBirthdate, teenGroup, teenPost, ubDate } from "./harness/teen";
import { teenFlagForFile } from "./harness/teen-flag";

// AC-M5-17, AC-M5-18: promote_teens() moves a teen on the 16th birthday (not the day
// before), idempotently, also at login; friendships become mutual follows once both are Main.
teenFlagForFile();
let x: FreshUser, y: FreshUser, z: FreshUser, parents: FreshUser[] = [];
let zPost: string;
const promote = async (id?: string) => (await admin().rpc("promote_teens", id ? { p_user: id } : {})).data as number;
const space = async (id: string) => (await admin().from("profiles").select("space").eq("id", id).single()).data?.space;
const follows = async (a: string, b: string) =>
  (await admin().from("follows").select("follower_id").eq("follower_id", a).eq("followee_id", b)).data?.length ?? 0;

beforeAll(async () => {
  const [p, q, r] = [await approvedTeen("prx"), await approvedTeen("pry"), await approvedTeen("prz")];
  [x, y, z] = [p.teen, q.teen, r.teen];
  parents = [p.parent, q.parent, r.parent];
  await befriend(x.id, z.id);
  await teenGroup(x.id, [z.id]);
  zPost = (await teenPost(z)).id;
});
afterAll(() => dropAll([x, y, z, ...parents]));

describe("promote_teens", () => {
  it("the day before the 16th birthday: no move", async () => {
    await setBirthdate(x.id, ubDate(16, 1));
    expect(await promote(x.id)).toBe(0);
    expect(await space(x.id)).toBe("teen");
  });

  it("on the 16th birthday: moved once, with the teen name, unverified, link revoked", async () => {
    const name = (await admin().from("teen_profiles").select("display_name").eq("user_id", x.id).single()).data!.display_name;
    await setBirthdate(x.id, ubDate(16));
    expect(await promote(x.id)).toBe(1);
    expect(await promote(x.id)).toBe(0);
    expect((await admin().from("profiles").select("space, display_name, avatar_path").eq("id", x.id).single()).data)
      .toEqual({ space: "main", display_name: name, avatar_path: null });
    expect((await admin().from("teen_profiles").select("user_id").eq("user_id", x.id)).data).toEqual([]);
    expect((await admin().from("teen_settings").select("teen_id").eq("teen_id", x.id)).data).toEqual([]);
    expect((await admin().from("teen_group_members").select("group_id").eq("user_id", x.id)).data).toEqual([]);
    expect((await admin().from("parent_links").select("status, revoke_reason").eq("teen_id", x.id)).data)
      .toEqual([{ status: "revoked", revoke_reason: "promoted" }]);
    expect((await admin().from("verifications").select("verified").eq("user_id", x.id)).data ?? []).toEqual([]);
    expect((await admin().from("notifications").select("type").eq("user_id", x.id).eq("target_type", "promotion")).data).toEqual([{ type: "system" }]);
  });

  it("a friend still a teen: no follow yet, and the promoted user sees no teen content", async () => {
    expect(await follows(x.id, z.id)).toBe(0);
    expect((await x.db.from("teen_posts").select("id").eq("id", zPost)).data).toEqual([]);
    expect((await x.db.from("teen_profiles").select("user_id").eq("user_id", z.id)).data).toEqual([]);
    expect((await z.db.from("teen_profiles").select("user_id").eq("user_id", x.id)).data).toEqual([]);
  });

  it("when the friend turns 16 too, the friendship becomes a mutual follow", async () => {
    await setBirthdate(z.id, ubDate(16));
    expect(await promote()).toBeGreaterThanOrEqual(1);
    expect(await follows(x.id, z.id)).toBe(1);
    expect(await follows(z.id, x.id)).toBe(1);
  });

  it("touch_login promotes the caller", async () => {
    await setBirthdate(y.id, ubDate(17));
    expect((await y.db.rpc("touch_login")).error).toBeNull();
    expect(await space(y.id)).toBe("main");
  });
});
