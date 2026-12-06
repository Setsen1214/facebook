import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin, sql } from "./harness/admin";
import { as, asAal1 } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { dropAll, postAs, socialUsers } from "./harness/social";

// admin_metrics() (T-M2-63, AC-M2-31). RLS files run one at a time, so the test compares
// the metrics before and after its own fixtures (deltas), never global totals.
// Fixtures: a (signup 3 days ago, active on day+1), b (3 days ago, not back),
// c (10 days ago, active on day+7), t (today), d (demo: never counts).
type Ret = { eligible: number; returned: number };
type M = { users: number; verified: number; signups_today: number; signups_7d: number; d1: Ret; d7: Ret;
  posts_week: number; active_week: number; open_reports: number; per_source: { slug: string; signups: number }[] };
let a: FreshUser, b: FreshUser, c: FreshUser, t: FreshUser, d: FreshUser;
let before: M, after: M;
const slug = `mx-${randomUUID().slice(0, 8)}`;
const UB = "(now() at time zone 'Asia/Ulaanbaatar')::date";

// M6: D1/D7 and weekly numbers come from today's metrics_daily row, so refresh it first.
async function metrics(): Promise<M> {
  await admin().rpc("refresh_metrics", {});
  const { data, error } = await (await as("moderator")).rpc("admin_metrics");
  if (error) throw new Error(`admin_metrics: ${error.message}`);
  return data as unknown as M;
}
const backdate = (id: string, days: number) => sql(`update public.profiles set created_at = now() - interval '${days} days' where id = '${id}'`);
const activity = (id: string, offset: number, demo = false) =>
  sql(`insert into public.user_activity_days (user_id, day, is_demo) values ('${id}', ${UB} - ${offset}, ${demo}) on conflict do nothing`);

beforeAll(async () => {
  before = await metrics();
  [a, b, c, t, d] = await socialUsers("ma", "mb", "mc", "mt", "md");
  await sql(`delete from public.user_activity_days where user_id in ('${a.id}','${b.id}','${c.id}','${t.id}','${d.id}')`);
  await backdate(a.id, 3); await backdate(b.id, 3); await backdate(c.id, 10); await backdate(d.id, 3);
  await activity(a.id, 2); await activity(c.id, 3); await activity(d.id, 2, true);
  await admin().from("profiles").update({ is_demo: true }).eq("id", d.id);
  await postAs(a, "metrics post");
  await admin().from("posts").update({ is_demo: true }).eq("id", await postAs(d, "demo post"));
  await admin().from("sources").insert({ slug, label: `Metrics ${slug}` });
  await admin().from("profile_private").update({ ref_source: slug }).eq("user_id", a.id);
  await a.db.from("reports").insert({ reporter_id: a.id, target_type: "profile", target_id: b.id, reason: "spam" });
  await admin().from("reports").insert({ reporter_id: d.id, target_type: "profile", target_id: b.id, reason: "spam", is_demo: true });
  after = await metrics();
});
afterAll(async () => {
  await dropAll([a, b, c, t, d]);
  await admin().from("sources").delete().eq("slug", slug);
});

describe("admin_metrics", () => {
  it("counts real users only (demo excluded)", () => {
    expect(after.users - before.users).toBe(4);
    expect(after.verified - before.verified).toBe(4);
    expect(after.signups_today - before.signups_today).toBe(1);
    expect(after.signups_7d - before.signups_7d).toBe(3);
  });

  it("D1 and D7 return match the fixtures", () => {
    expect(after.d1.eligible - before.d1.eligible).toBe(3);
    expect(after.d1.returned - before.d1.returned).toBe(1);
    expect(after.d7.eligible - before.d7.eligible).toBe(1);
    expect(after.d7.returned - before.d7.returned).toBe(1);
  });

  it("posts per week, active users, open reports and per source", () => {
    expect(after.posts_week - before.posts_week).toBe(1);
    expect(after.active_week - before.active_week).toBe(2);
    expect(after.open_reports - before.open_reports).toBe(1);
    expect(after.per_source.find((s) => s.slug === slug)?.signups).toBe(1);
  });

  it("is staff only and needs aal2", async () => {
    expect((await a.db.rpc("admin_metrics")).error?.code).toBe("42501");
    expect((await (await asAal1("moderator")).rpc("admin_metrics")).error?.code).toBe("42501");
  });
});
