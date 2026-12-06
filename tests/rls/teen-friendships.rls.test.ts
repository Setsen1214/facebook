import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import type { FreshUser } from "./harness/fresh";
import { dropAll, socialUser } from "./harness/social";
import { approvedTeen, handleOf, teenGroup, teenUser } from "./harness/teen";
import { teenFlagForFile } from "./harness/teen-flag";

// AC-M5-04, AC-M5-09, AC-M5-10: approved teens find each other only by exact handle code or
// inside a shared active group; the other side accepts; adults (even with the code) cannot
// request; the linked parent sees and removes friendships but cannot create them.
teenFlagForFile();
let a: FreshUser, pa: FreshUser, b: FreshUser, c: FreshUser, d: FreshUser, pending: FreshUser, adult: FreshUser;
let reqId: string;
const req = (u: FreshUser, code?: string, user?: string) =>
  u.db.rpc("teen_request_friend", { p_handle_code: code, p_user: user });

beforeAll(async () => {
  ({ teen: a, parent: pa } = await approvedTeen("tfa"));
  ({ teen: b } = await approvedTeen("tfb"));
  ({ teen: c } = await approvedTeen("tfc"));
  ({ teen: d } = await approvedTeen("tfd"));
  pending = await teenUser("tfpe");
  adult = await socialUser("tfad");
  await teenGroup(a.id, [c.id]);
});
afterAll(() => dropAll([a, pa, b, c, d, pending, adult]));

describe("teen friend requests", () => {
  it("by exact handle code; the recipient sees the request and the requester's profile", async () => {
    const r = await req(a, (await handleOf(b.id)).toLowerCase());
    expect(r.error).toBeNull();
    reqId = r.data as string;
    expect((await b.db.from("teen_friendships").select("status").eq("id", reqId)).data).toEqual([{ status: "pending" }]);
    expect((await b.db.from("teen_profiles").select("user_id").eq("user_id", a.id)).data).toHaveLength(1);
    expect((await req(a, await handleOf(b.id))).error?.message).toContain("exists");
  });

  it("only the other side accepts", async () => {
    expect((await a.db.rpc("teen_respond_friend", { p_id: reqId, p_accept: true })).error?.message).toContain("not_found");
    expect((await b.db.rpc("teen_respond_friend", { p_id: reqId, p_accept: true })).error).toBeNull();
  });

  it("by user id only with a shared active group", async () => {
    expect((await req(a, undefined, d.id)).error?.message).toContain("not_found");
    expect((await req(a, undefined, c.id)).error).toBeNull();
  });

  it("an unapproved teen can neither send nor receive", async () => {
    expect((await req(pending, await handleOf(b.id))).error?.message).toContain("not_approved");
    expect((await req(d, await handleOf(pending.id))).error?.message).toContain("not_found");
  });

  it("an adult with the handle code cannot request and reads no friendships", async () => {
    expect((await req(adult, await handleOf(b.id))).error?.message).toContain("not_allowed");
    expect((await adult.db.from("teen_friendships").select("id")).data).toEqual([]);
  });

  it("requests are refused when the recipient's settings forbid them", async () => {
    await admin().from("teen_settings").update({ friend_requests_allowed: false }).eq("teen_id", d.id);
    expect((await req(b, await handleOf(d.id))).error?.message).toContain("requests_off");
  });

  it("no direct inserts", async () => {
    const [lo, hi] = a.id < d.id ? [a.id, d.id] : [d.id, a.id];
    const ins = await a.db.from("teen_friendships").insert({ user_lo: lo, user_hi: hi, requested_by: a.id, status: "accepted" });
    expect(ins.error?.code).toBe("42501");
  });

  it("the linked parent sees the teen's friendships and removes one; another adult cannot", async () => {
    expect((await pa.db.from("teen_friendships").select("id").eq("id", reqId)).data).toHaveLength(1);
    expect((await adult.db.rpc("teen_remove_friend", { p_other: b.id, p_teen: a.id })).error?.message).toContain("not_allowed");
    expect((await pa.db.rpc("teen_remove_friend", { p_other: b.id, p_teen: a.id })).error).toBeNull();
    expect((await admin().from("teen_friendships").select("status").eq("id", reqId).single()).data?.status).toBe("removed");
  });

  it("a removed friend can be asked again", async () => {
    expect((await req(b, await handleOf(a.id))).error).toBeNull();
  });
});
