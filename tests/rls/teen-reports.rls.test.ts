import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { dropAll, postAs, socialUser } from "./harness/social";
import { approvedTeen, befriend, teenGroup, teenPost } from "./harness/teen";
import { teenFlagForFile } from "./harness/teen-flag";
import { dropTeenRetained } from "./harness/teen-retained";

// AC-M5-13: reports filed by teens are urgent, as are reports on teen targets and any
// minor_safety report; a teen message report snapshots the chat; reporters (and parents)
// never read the snapshot or other people's reports; staff see the urgent priority.
teenFlagForFile();
let a: FreshUser, pa: FreshUser, b: FreshUser, adult: FreshUser;
let post: string, group: string, message: string, mainPost: string, conv: string;
const report = (u: FreshUser, target_type: string, target_id: string, reason = "spam") =>
  u.db.from("reports").insert({ reporter_id: u.id, target_type, target_id, reason }).select("id, priority, status").single();

beforeAll(async () => {
  ({ teen: a, parent: pa } = await approvedTeen("tra"));
  ({ teen: b } = await approvedTeen("trb"));
  adult = await socialUser("trad");
  await befriend(a.id, b.id);
  group = await teenGroup(b.id, [a.id]);
  post = (await teenPost(b)).id;
  conv = (await a.db.rpc("open_teen_conversation", { p_other: b.id })).data as string;
  message = (await b.db.from("messages").insert({ conversation_id: conv, sender_id: b.id, body: "Сайн уу" }).select("id").single()).data!.id;
  mainPost = await postAs(adult, "энгийн нийтлэл");
});
afterAll(async () => {
  await dropAll([a, pa, b, adult]);
  await dropTeenRetained([conv]);
});

describe("teen reports", () => {
  it("a teen's report on a teen post, group or profile is urgent even for spam", async () => {
    for (const [type, id] of [["teen_post", post], ["teen_group", group], ["profile", b.id]] as const) {
      const r = await report(a, type, id);
      expect(r.error, type).toBeNull();
      expect(r.data, type).toMatchObject({ priority: "urgent", status: "open" });
    }
  });

  it("a teen message report is urgent and snapshots the chat; a non-participant cannot file it", async () => {
    const r = await report(a, "message", message, "harassment");
    expect(r.data?.priority).toBe("urgent");
    const snap = (await admin().from("reports").select("snapshot").eq("id", r.data!.id).single()).data!.snapshot as { body: string }[];
    expect(snap.map((m) => m.body)).toContain("Сайн уу");
    expect((await report(adult, "message", message)).error?.code).toBe("42501");
    expect((await report(pa, "message", message)).error?.code).toBe("42501");
  });

  it("minor_safety on any target is urgent; an ordinary adult report stays normal", async () => {
    expect((await report(adult, "post", mainPost, "minor_safety")).data?.priority).toBe("urgent");
    expect((await report(adult, "post", mainPost)).data?.priority).toBe("normal");
  });

  it("the reporter reads only own reports, never the snapshot; the parent sees none of the teen's", async () => {
    expect((await a.db.from("reports").select("snapshot").limit(1)).error).not.toBeNull();
    const own = (await a.db.from("reports").select("reporter_id")).data ?? [];
    expect(own.length).toBeGreaterThan(0);
    expect(own.every((r) => r.reporter_id === a.id)).toBe(true);
    expect((await pa.db.from("reports").select("id").eq("reporter_id", a.id)).data).toEqual([]);
    expect((await adult.db.from("reports").select("id").eq("reporter_id", a.id)).data).toEqual([]);
  });

  it("staff at aal2 see the teen's reports as urgent", async () => {
    const mod = await as("moderator");
    const rows = (await mod.from("reports").select("priority").eq("reporter_id", a.id)).data ?? [];
    expect(rows.length).toBeGreaterThanOrEqual(4);
    expect(rows.every((r) => r.priority === "urgent")).toBe(true);
  });
});
