import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as, asAal1 } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { dropAll, postAs, socialUsers } from "./harness/social";
import { ensureUser } from "./harness/users";

// reports RLS (AC-M2-19, AC-M2-20, AC-M2-25).
let r: FreshUser, other: FreshUser, peer: FreshUser;
let post: string, msgId: string;
const report = (u: FreshUser, target_type: string, target_id: string, reason = "spam") =>
  u.db.from("reports").insert({ reporter_id: u.id, target_type, target_id, reason }).select("id, priority, status").single();

beforeAll(async () => {
  [r, other, peer] = await socialUsers("ra", "ro", "rp");
  post = await postAs(other, "spam post");
  const conv = (await r.db.rpc("open_conversation", { p_other: peer.id })).data as string;
  for (let i = 0; i < 22; i++) {
    const m = await peer.db.from("messages").insert({ conversation_id: conv, sender_id: peer.id, body: `m${i}` }).select("id").single();
    msgId = m.data!.id;
  }
});
afterAll(() => dropAll([r, other, peer]));

describe("reports", () => {
  it("creates reports for post, comment, profile, business and message targets", async () => {
    for (const t of ["post", "comment", "profile", "business"]) expect((await report(r, t, post)).error, t).toBeNull();
    expect((await report(r, "message", msgId)).error).toBeNull();
  });

  it("reason is required and must be known", async () => {
    const noReason = { reporter_id: r.id, target_type: "post", target_id: post } as unknown as { reason: string; reporter_id: string; target_type: string; target_id: string };
    expect((await r.db.from("reports").insert(noReason)).error).not.toBeNull();
    expect((await report(r, "post", post, "boring")).error).not.toBeNull();
  });

  it("minor_safety and teen targets are urgent; others normal; status forced open", async () => {
    expect((await report(r, "post", post, "minor_safety")).data?.priority).toBe("urgent");
    const teen = await ensureUser("teen");
    expect((await report(r, "profile", teen.id)).data?.priority).toBe("urgent");
    expect((await report(r, "post", post)).data).toMatchObject({ priority: "normal", status: "open" });
  });

  it("a message report snapshots the last 20 messages; non-participants cannot report it", async () => {
    const id = (await report(r, "message", msgId)).data!.id;
    const snap = (await admin().from("reports").select("snapshot").eq("id", id).single()).data!.snapshot as { body: string }[];
    expect(snap).toHaveLength(20);
    expect(snap[19]!.body).toBe("m21");
    expect((await report(other, "message", msgId)).error?.code).toBe("42501");
  });

  it("the reporter sees own reports without staff fields; others see none", async () => {
    expect(((await r.db.from("reports").select("id, status")).data ?? []).length).toBeGreaterThan(0);
    expect((await r.db.from("reports").select("snapshot")).error?.code).toBe("42501");
    expect((await r.db.from("reports").select("decided_by")).error?.code).toBe("42501");
    expect((await other.db.from("reports").select("id").eq("reporter_id", r.id)).data).toEqual([]);
  });

  it("cannot report as someone else or set status/priority", async () => {
    expect((await r.db.from("reports").insert({ reporter_id: other.id, target_type: "post", target_id: post, reason: "spam" })).error?.code).toBe("42501");
    expect((await r.db.from("reports").insert({ reporter_id: r.id, target_type: "post", target_id: post, reason: "spam", status: "upheld" })).error?.code).toBe("42501");
    expect((await r.db.from("reports").update({ note: "x" }).eq("reporter_id", r.id)).error?.code).toBe("42501");
  });

  it("staff at aal2 read the queue and details; at aal1 they do not", async () => {
    const mod = await as("moderator");
    const id = (await r.db.from("reports").select("id").limit(1).single()).data!.id;
    expect((await mod.from("reports").select("id").eq("id", id)).data).toHaveLength(1);
    expect(((await mod.rpc("report_details", { p_id: id })).data as { snapshot?: unknown })?.snapshot).toBeDefined();
    const weak = await asAal1("moderator");
    expect((await weak.from("reports").select("id").eq("id", id)).data).toEqual([]);
    expect((await r.db.rpc("report_details", { p_id: id })).error?.code).toBe("42501");
  });
});
