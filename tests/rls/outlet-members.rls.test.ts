import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { approvedOutlet } from "./harness/news";
import { dropAll, socialUser, socialUsers } from "./harness/social";

// outlet_members RLS (AC-M4-02, AC-X-01): owner rows come from decide_outlet(); the owner
// of an approved outlet adds verified authors; nobody else writes; every user reads.
let owner: FreshUser, author: FreshUser, other: FreshUser, unverified: FreshUser;
let outlet: string;

beforeAll(async () => {
  [owner, author, other] = await socialUsers("mo", "ma", "mx");
  unverified = await socialUser("mu", { verified: false });
  outlet = await approvedOutlet(owner);
});
afterAll(() => dropAll([owner, author, other, unverified]));

const add = (u: FreshUser, userId: string, role = "author", outletId = outlet) =>
  u.db.from("outlet_members").insert({ outlet_id: outletId, user_id: userId, role });

describe("outlet_members", () => {
  it("the owner adds a verified author; not an owner row, not an unverified user", async () => {
    expect((await add(owner, author.id)).error).toBeNull();
    expect((await add(owner, other.id, "owner")).error?.code).toBe("42501");
    expect((await add(owner, unverified.id)).error?.code).toBe("42501");
  });

  it("an author, another user or anon cannot add members", async () => {
    expect((await add(author, other.id)).error?.code).toBe("42501");
    expect((await add(other, other.id)).error?.code).toBe("42501");
    expect((await (await as("anon")).from("outlet_members").insert({ outlet_id: outlet, user_id: other.id, role: "author" })).error).not.toBeNull();
  });

  it("the owner of a suspended outlet cannot add authors", async () => {
    const suspended = await approvedOutlet(other, "suspended");
    expect((await add(other, author.id, "author", suspended)).error?.code).toBe("42501");
  });

  it("signed-in users read memberships; anon does not; nobody updates or deletes", async () => {
    expect((await other.db.from("outlet_members").select("user_id").eq("outlet_id", outlet)).data?.length).toBeGreaterThanOrEqual(2);
    expect((await (await as("anon")).from("outlet_members").select("id").eq("outlet_id", outlet)).data ?? []).toEqual([]);
    expect((await owner.db.from("outlet_members").update({ role: "owner" }).eq("user_id", author.id)).error?.code).toBe("42501");
    await owner.db.from("outlet_members").delete().eq("user_id", author.id);
    expect((await admin().from("outlet_members").select("id").eq("outlet_id", outlet).eq("user_id", author.id)).data).toHaveLength(1);
  });
});
