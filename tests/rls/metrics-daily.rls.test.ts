import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { dropAll, seedPost, socialUser } from "./harness/social";

// metrics_daily, metrics_snapshot(), refresh_metrics() (spec data 8, AC-M6-17, AC-M6-22):
// D1/D7 and posts per user per week from fixtures on 2019 days (no other data lives there);
// demo users, demo activity days and demo posts never count. Staff read the rollup only.
const DAY = "2019-03-10";
let a: FreshUser, b: FreshUser, d: FreshUser;
type Snap = Record<string, number>;
const snap = async (day = DAY) => (await admin().rpc("metrics_snapshot", { p_day: day })).data as unknown as Snap;

beforeAll(async () => {
  [a, b, d] = await Promise.all([socialUser("mda"), socialUser("mdb"), socialUser("mdd")]);
  const back = await admin().from("profiles").update({ created_at: "2019-03-01T04:00:00Z" }).in("id", [a.id, b.id, d.id]).select("id");
  if (back.error || back.data.length !== 3) throw new Error(`backdate failed: ${back.error?.message}`);
  await admin().from("verifications").update({ verified_at: "2019-03-02T04:00:00Z" }).in("user_id", [a.id, b.id, d.id]);
  await admin().from("profiles").update({ is_demo: true }).eq("id", d.id);
  const act = await admin().from("user_activity_days").insert([
    { user_id: a.id, day: "2019-03-02", is_demo: false }, { user_id: a.id, day: "2019-03-08", is_demo: false },
    { user_id: d.id, day: "2019-03-02", is_demo: true }, { user_id: d.id, day: "2019-03-08", is_demo: true },
  ]);
  if (act.error) throw new Error(`activity failed: ${act.error.message}`);
  await seedPost(a.id, "Бодит пост", "2019-03-09T04:00:00Z");
  const demoPost = await seedPost(d.id, "Демо пост", "2019-03-09T05:00:00Z");
  await admin().from("posts").update({ is_demo: true }).eq("id", demoPost);
});
afterAll(async () => {
  await admin().from("metrics_daily").delete().lt("day", "2020-01-01");
  await admin().rpc("refresh_metrics", {});
  await dropAll([a, b, d]);
});

describe("metrics_snapshot", () => {
  it("D1 and D7 count real users only", async () => {
    expect(await snap()).toMatchObject({ d1_eligible: 2, d1_returned: 1, d7_eligible: 2, d7_returned: 1 });
  });

  it("posts and active users of the week exclude demo rows", async () => {
    expect(await snap()).toMatchObject({ posts_week: 1, active_week: 1, signups: 0, verified: 2 });
    expect(await snap("2019-03-01")).toMatchObject({ signups: 2, d1_eligible: 0, posts_week: 0 });
  });

  it("a day before the 7th day has no D7 cohort yet", async () => {
    expect(await snap("2019-03-07")).toMatchObject({ d1_eligible: 2, d7_eligible: 0 });
  });
});

describe("refresh_metrics + metrics_daily", () => {
  it("writes one row per day with the snapshot values and rates", async () => {
    expect((await admin().rpc("refresh_metrics", { p_from: "2019-03-09", p_to: DAY })).data).toBe(2);
    const row = (await admin().from("metrics_daily").select("*").eq("day", DAY).single()).data!;
    expect(row).toMatchObject({ d1_eligible: 2, d1_returned: 1, posts_week: 1, active_week: 1 });
    expect(Number(row.d1_return)).toBe(0.5);
    expect(Number(row.d7_return)).toBe(0.5);
  });

  it("staff read the rollup; users and anon do not; nobody else refreshes", async () => {
    expect((await (await as("moderator")).from("metrics_daily").select("day").eq("day", DAY)).data).toHaveLength(1);
    expect((await a.db.from("metrics_daily").select("day")).data).toEqual([]);
    expect((await (await as("anon")).from("metrics_daily").select("day")).error).not.toBeNull();
    for (const db of [a.db, await as("admin")]) {
      expect((await db.rpc("refresh_metrics", {})).error).not.toBeNull();
      expect((await db.rpc("metrics_snapshot", { p_day: DAY })).error).not.toBeNull();
    }
  });

  it("admin_metrics reads D1/D7 from today's rollup row", async () => {
    await admin().rpc("refresh_metrics", {});
    const today = (await admin().from("metrics_daily").select("*").order("day", { ascending: false }).limit(1).single()).data!;
    const m = (await (await as("moderator")).rpc("admin_metrics")).data as { d1: Snap; posts_week: number };
    expect(m.d1).toEqual({ eligible: today.d1_eligible, returned: today.d1_returned });
    expect(m.posts_week).toBe(today.posts_week);
  });
});
