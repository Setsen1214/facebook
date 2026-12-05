import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { as } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { approvedOutlet } from "./harness/news";
import { dropAll, socialUsers } from "./harness/social";

// outlet_follows RLS (AC-M4-05, AC-X-01): owner only; only approved outlets can be followed.
let owner: FreshUser, fan: FreshUser, other: FreshUser;
let outlet: string, pending: string;

beforeAll(async () => {
  [owner, fan, other] = await socialUsers("fo", "ff", "fx");
  outlet = await approvedOutlet(owner);
  pending = await approvedOutlet(other, "pending");
});
afterAll(() => dropAll([owner, fan, other]));

const follow = (u: FreshUser, outletId: string, userId = u.id) =>
  u.db.from("outlet_follows").insert({ user_id: userId, outlet_id: outletId });

describe("outlet_follows", () => {
  it("a user follows an approved outlet once; not a pending one; never for someone else", async () => {
    expect((await follow(fan, outlet)).error).toBeNull();
    expect((await follow(fan, outlet)).error?.code).toBe("23505");
    expect((await follow(fan, pending)).error?.code).toBe("42501");
    expect((await follow(fan, outlet, other.id)).error?.code).toBe("42501");
    expect((await (await as("anon")).from("outlet_follows").insert({ user_id: fan.id, outlet_id: outlet })).error).not.toBeNull();
  });

  it("follows are private to their owner; the owner unfollows", async () => {
    expect((await fan.db.from("outlet_follows").select("outlet_id")).data).toEqual([{ outlet_id: outlet }]);
    expect((await other.db.from("outlet_follows").select("id").eq("user_id", fan.id)).data).toEqual([]);
    expect((await owner.db.from("outlet_follows").select("id").eq("outlet_id", outlet)).data).toEqual([]);
    await other.db.from("outlet_follows").delete().eq("user_id", fan.id);
    expect((await fan.db.from("outlet_follows").select("id")).data).toHaveLength(1);
    await fan.db.from("outlet_follows").delete().eq("outlet_id", outlet);
    expect((await fan.db.from("outlet_follows").select("id")).data).toEqual([]);
  });
});
