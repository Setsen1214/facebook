import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { dropAll } from "./harness/social";
import { setTeenFlag } from "./harness/teen-flag";
import { buildTeenWorld, worldUsers, type TeenWorld } from "./harness/teen-world";
import { dropTeenRetained } from "./harness/teen-retained";

// AC-M5-11, AC-M5-15: the linked parent (and staff) never read a teen's DMs: zero rows on
// conversations and messages, no dm-media; reading or marking read is impossible.
let w: TeenWorld;
let parent: FreshUser;

beforeAll(async () => {
  await setTeenFlag(true);
  w = await buildTeenWorld("tdp");
  parent = w.parentA;
});
afterAll(async () => {
  await setTeenFlag(false);
  await dropAll(worldUsers(w));
  await dropTeenRetained([w.conv]);
});

describe("parents and teen DMs", () => {
  it("the teen reads the conversation; the parent reads zero rows", async () => {
    expect((await w.a.db.from("messages").select("id").eq("conversation_id", w.conv)).data).toHaveLength(1);
    expect((await parent.db.from("conversations").select("id").eq("id", w.conv)).data).toEqual([]);
    expect((await parent.db.from("messages").select("id").eq("conversation_id", w.conv)).data).toEqual([]);
    expect((await parent.db.from("messages").select("id")).data).toEqual([]);
  });

  it("the parent cannot mark read or send", async () => {
    await parent.db.from("messages").update({ read_at: new Date().toISOString() }).eq("id", w.message);
    expect((await admin().from("messages").select("read_at").eq("id", w.message).single()).data?.read_at).toBeNull();
    expect((await parent.db.from("messages").insert({ conversation_id: w.conv, sender_id: parent.id, body: "x" })).error).not.toBeNull();
  });

  it("parent_overview carries no message data", async () => {
    const o = (await parent.db.rpc("parent_overview", { p_teen: w.a.id })).data as Record<string, unknown>;
    expect(Object.keys(o).sort()).toEqual(["approved", "display_name", "friends", "groups", "settings", "teen_id"]);
  });

  it("staff have no direct DM access either", async () => {
    expect((await (await as("moderator")).from("messages").select("id").eq("conversation_id", w.conv)).data).toEqual([]);
  });

  it("with the flag off even the teens cannot read teen DMs", async () => {
    await setTeenFlag(false);
    expect((await w.a.db.from("messages").select("id").eq("conversation_id", w.conv)).data).toEqual([]);
    expect((await w.a.db.from("conversations").select("id").eq("id", w.conv)).data).toEqual([]);
    await setTeenFlag(true);
  });
});
