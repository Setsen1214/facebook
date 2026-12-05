import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { completedDeal } from "./harness/market";
import { dropAll, socialUser, socialUsers } from "./harness/social";
import { markVerified } from "./harness/users";
import { dropScamData } from "./harness/scam-cleanup";

// trust_scores (AC-M3-07, AC-M3-08): public to Main, written only by compute_trust_score
// in the same transaction as a completed deal, a review, an upheld scam report, verification.
let a: FreshUser, b: FreshUser, late: FreshUser;
const score = async (u: FreshUser) =>
  (await admin().from("trust_scores").select("score, breakdown").eq("user_id", u.id).maybeSingle()).data;

beforeAll(async () => {
  [a, b] = await socialUsers("ta1", "tb1");
  late = await socialUser("tl1", { verified: false });
});
afterAll(async () => {
  await dropScamData([a, b, late]);
  await dropAll([a, b, late]);
});

describe("trust_scores", () => {
  it("verification computes the score: 50 + 10", async () => {
    expect((await score(a))?.score).toBe(60);
    expect(await score(late)).toBeNull();
    await markVerified(late.id);
    expect((await score(late))?.score).toBe(60);
  });

  it("a completed deal adds 2 to both parties", async () => {
    await completedDeal(a, b);
    expect((await score(a))?.score).toBe(62);
    expect((await score(b))?.score).toBe(62);
  });

  it("a review recomputes the subject's score (counts only from 3 reviews)", async () => {
    await completedDeal(a, b);
    await completedDeal(a, b); // three completed deals in all
    const all = (await admin().from("deals").select("id").eq("seller_id", a.id)).data!.map((d) => d.id);
    for (const id of all) await b.db.from("reviews").insert({ deal_id: id, author_id: b.id, subject_id: a.id, stars: 5 });
    const s = await score(a);
    const reviews = (s!.breakdown as { key: string; points: number; count: number }[]).find((p) => p.key === "reviews")!;
    expect(reviews).toMatchObject({ count: 3, points: 10 });
    expect(s!.score).toBe(50 + 10 + 6 + 10);
  });

  it("an upheld scam report lowers the score by 20; dismissing it restores it", async () => {
    const before = (await score(b))!.score;
    const r = await admin().from("scam_reports").insert({
      reporter_id: a.id, subject_kind: "profile", subject_profile_id: b.id, scam_type: "non_delivery", description: "Бараа ирээгүй, мөнгө авсан.",
    }).select("id").single();
    const mod = await as("moderator");
    expect((await mod.rpc("decide_scam_report", { p_id: r.data!.id, p_decision: "uphold", p_reason: "Нотлогдсон" })).error).toBeNull();
    expect((await score(b))!.score).toBe(before - 20);
    await admin().from("scam_reports").update({ status: "dismissed" }).eq("id", r.data!.id);
    expect((await score(b))!.score).toBe(before);
  });

  it("Main users read scores; teens and anon do not; nobody writes", async () => {
    expect((await b.db.from("trust_scores").select("score").eq("user_id", a.id)).data).toHaveLength(1);
    expect((await (await as("teen")).from("trust_scores").select("score").eq("user_id", a.id)).data).toEqual([]);
    expect((await (await as("anon")).from("trust_scores").select("score").eq("user_id", a.id)).data ?? []).toEqual([]);
    expect((await a.db.from("trust_scores").update({ score: 100 }).eq("user_id", a.id)).error?.code).toBe("42501");
    expect((await a.db.rpc("compute_trust_score", { p_uid: a.id })).error).not.toBeNull();
  });
});
