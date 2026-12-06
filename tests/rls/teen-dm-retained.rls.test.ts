import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as, asAal1 } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { dropAll } from "./harness/social";
import { approvedTeen, befriend } from "./harness/teen";
import { teenFlagForFile } from "./harness/teen-flag";
import { dropTeenRetained } from "./harness/teen-retained";

// Review fix L15: a deleted teen DM is tombstoned for both participants, but its body is
// kept for 30 days in teen_dm_retained, readable only by staff at aal2, then purged.
teenFlagForFile();
let a: FreshUser, b: FreshUser, pa: FreshUser, pb: FreshUser, msg: string, conv: string;
const retained = (db: FreshUser["db"]) => db.from("teen_dm_retained").select("body").eq("message_id", msg);

beforeAll(async () => {
  const [x, y] = [await approvedTeen("rta"), await approvedTeen("rtb")];
  [a, pa, b, pb] = [x.teen, x.parent, y.teen, y.parent];
  await befriend(a.id, b.id);
  conv = (await a.db.rpc("open_teen_conversation", { p_other: b.id })).data as string;
  const ins = await a.db.from("messages").insert({ conversation_id: conv, sender_id: a.id, body: "evidence-body" }).select("id").single();
  if (ins.error || !ins.data) throw new Error(`teen message failed: ${ins.error?.message}`);
  msg = ins.data.id;
  const del = await a.db.from("messages").update({ deleted_at: new Date().toISOString() }).eq("id", msg);
  if (del.error) throw new Error(`delete failed: ${del.error.message}`);
});
afterAll(async () => {
  await dropAll([a, b, pa, pb]);
  await dropTeenRetained([conv]);
});

describe("teen DM retention", () => {
  it("the message is a tombstone for both participants", async () => {
    for (const u of [a, b]) {
      const row = await u.db.from("messages").select("body, deleted_at").eq("id", msg).single();
      expect(row.data?.body).toBeNull();
      expect(row.data?.deleted_at).not.toBeNull();
    }
  });

  it("the peer, the sender and the parents cannot read the kept body", async () => {
    for (const u of [b, a, pa, pb]) expect((await retained(u.db)).data ?? []).toEqual([]);
    expect((await retained(await asAal1("moderator"))).data ?? []).toEqual([]);
  });

  it("staff at aal2 read the kept body", async () => {
    expect((await retained(await as("moderator"))).data).toEqual([{ body: "evidence-body" }]);
  });

  it("the copy is purged after 30 days", async () => {
    const old = new Date(Date.now() - 31 * 86_400_000).toISOString();
    await admin().from("teen_dm_retained").update({ deleted_at: old }).eq("message_id", msg);
    await admin().rpc("purge_teen_archives");
    expect((await retained(admin())).data).toEqual([]);
  });

  it("the test harness drops kept copies by conversation (review N6)", async () => {
    const [id, c] = [randomUUID(), randomUUID()];
    const row = { message_id: id, conversation_id: c, sender_id: null, body: "x", sent_at: new Date().toISOString() };
    expect((await admin().from("teen_dm_retained").insert(row)).error).toBeNull();
    await dropTeenRetained([c, undefined]);
    expect((await admin().from("teen_dm_retained").select("message_id").eq("conversation_id", c)).data).toEqual([]);
  });
});
