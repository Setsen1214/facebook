import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import type { FreshUser } from "./harness/fresh";
import { dropAll } from "./harness/social";
import { approvedTeen, befriend, teenUser } from "./harness/teen";
import { teenFlagForFile } from "./harness/teen-flag";
import { dropTeenRetained } from "./harness/teen-retained";

// AC-M5-11: teen DMs between accepted, approved friends only; blocked when either side has
// dm_allowed=false, after a block, or for teens who are not friends or not approved.
teenFlagForFile();
let a: FreshUser, b: FreshUser, stranger: FreshUser, pending: FreshUser, ps: FreshUser[] = [];
let conv: string;
const send = (u: FreshUser, body = "Сайн уу") => u.db.from("messages").insert({ conversation_id: conv, sender_id: u.id, body });

beforeAll(async () => {
  const x = await approvedTeen("tma"), y = await approvedTeen("tmb"), z = await approvedTeen("tms");
  [a, b, stranger] = [x.teen, y.teen, z.teen];
  ps = [x.parent, y.parent, z.parent];
  pending = await teenUser("tmp");
  await befriend(a.id, b.id);
});
afterAll(async () => {
  await dropAll([a, b, stranger, pending, ...ps]);
  await dropTeenRetained([conv]);
});

describe("teen DMs", () => {
  it("friends open a teen conversation and exchange messages", async () => {
    const r = await a.db.rpc("open_teen_conversation", { p_other: b.id });
    expect(r.error).toBeNull();
    conv = r.data as string;
    expect((await b.db.rpc("open_teen_conversation", { p_other: a.id })).data).toBe(conv);
    expect((await send(a)).error).toBeNull();
    expect((await send(b)).error).toBeNull();
    expect((await b.db.from("messages").select("id").eq("conversation_id", conv)).data).toHaveLength(2);
    expect((await admin().from("conversations").select("kind").eq("id", conv).single()).data?.kind).toBe("teen");
  });

  it("non-friends and unapproved teens cannot open one", async () => {
    expect((await a.db.rpc("open_teen_conversation", { p_other: stranger.id })).error).not.toBeNull();
    expect((await pending.db.rpc("open_teen_conversation", { p_other: a.id })).error).not.toBeNull();
    expect((await stranger.db.from("messages").select("id").eq("conversation_id", conv)).data).toEqual([]);
    expect((await send(stranger)).error).not.toBeNull();
  });

  it("dm_allowed=false on either side stops sending", async () => {
    await admin().from("teen_settings").update({ dm_allowed: false }).eq("teen_id", b.id);
    expect((await send(a)).error).not.toBeNull();
    expect((await send(b)).error).not.toBeNull();
    await admin().from("teen_settings").update({ dm_allowed: true }).eq("teen_id", b.id);
    expect((await send(a)).error).toBeNull();
  });

  it("a teen cannot open a Main conversation", async () => {
    expect((await a.db.rpc("open_conversation", { p_other: b.id })).error).not.toBeNull();
  });

  it("a block ends sending", async () => {
    await b.db.from("teen_blocks").insert({ blocker_id: b.id, blocked_id: a.id });
    expect((await send(a)).error).not.toBeNull();
  });
});
