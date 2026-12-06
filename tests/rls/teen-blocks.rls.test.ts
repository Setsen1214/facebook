import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import type { FreshUser } from "./harness/fresh";
import { dropAll, socialUser } from "./harness/social";
import { approvedTeen, befriend, handleOf } from "./harness/teen";
import { teenFlagForFile } from "./harness/teen-flag";

// teen_blocks: owner only; a block ends the friendship and hides the two from each other.
teenFlagForFile();
let a: FreshUser, b: FreshUser, c: FreshUser, adult: FreshUser, pa: FreshUser, pb: FreshUser, pc: FreshUser;
let friendship: string;

beforeAll(async () => {
  ({ teen: a, parent: pa } = await approvedTeen("tba"));
  ({ teen: b, parent: pb } = await approvedTeen("tbb"));
  ({ teen: c, parent: pc } = await approvedTeen("tbc"));
  adult = await socialUser("tbad");
  friendship = await befriend(a.id, b.id);
});
afterAll(() => dropAll([a, b, c, adult, pa, pb, pc]));

describe("teen_blocks", () => {
  it("a block ends the friendship and hides the profile both ways", async () => {
    expect((await b.db.from("teen_profiles").select("user_id").eq("user_id", a.id)).data).toHaveLength(1);
    expect((await a.db.from("teen_blocks").insert({ blocker_id: a.id, blocked_id: b.id })).error).toBeNull();
    expect((await admin().from("teen_friendships").select("status").eq("id", friendship).single()).data?.status).toBe("removed");
    expect((await b.db.from("teen_profiles").select("user_id").eq("user_id", a.id)).data).toEqual([]);
    expect((await a.db.from("teen_profiles").select("user_id").eq("user_id", b.id)).data).toEqual([]);
  });

  it("the blocked teen cannot send a new request (looks like not found)", async () => {
    expect((await b.db.rpc("teen_request_friend", { p_handle_code: await handleOf(a.id) })).error?.message).toContain("not_found");
  });

  it("only the blocker sees the block", async () => {
    expect((await a.db.from("teen_blocks").select("blocked_id")).data).toEqual([{ blocked_id: b.id }]);
    expect((await b.db.from("teen_blocks").select("blocked_id")).data).toEqual([]);
    expect((await pa.db.from("teen_blocks").select("blocked_id")).data).toEqual([]);
  });

  it("nobody blocks on someone else's behalf; adults cannot block teens", async () => {
    expect((await c.db.from("teen_blocks").insert({ blocker_id: a.id, blocked_id: c.id })).error).not.toBeNull();
    expect((await adult.db.from("teen_blocks").insert({ blocker_id: adult.id, blocked_id: c.id })).error).not.toBeNull();
  });

  it("unblocking is the blocker's", async () => {
    await b.db.from("teen_blocks").delete().eq("blocker_id", a.id);
    expect((await admin().from("teen_blocks").select("blocked_id").eq("blocker_id", a.id)).data).toHaveLength(1);
    await a.db.from("teen_blocks").delete().eq("blocked_id", b.id);
    expect((await admin().from("teen_blocks").select("blocked_id").eq("blocker_id", a.id)).data).toEqual([]);
  });
});
