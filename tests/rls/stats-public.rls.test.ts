import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as } from "./harness/as";
import { dropUser, freshUser } from "./harness/fresh";
import { bareTeen } from "./harness/teen";
import { withTeenSignup } from "./harness/teen-flag";
import { CONSENTS } from "./harness/users";

// stats_public + sources_public (spec R10, data 3, AC-M1-26, AC-M1-28): anon reads totals,
// per-source counts fold below 3 into "other" (label null), demo rows never count.
type Row = { label: string | null; count: number };
type Stats = { users: number; verified: number; waitlist: number; per_source: Row[] };
const tag = randomUUID().slice(0, 8);
const slugs: string[] = [];
const users: string[] = [];
const emails: string[] = [];

afterAll(async () => {
  for (const id of users) await dropUser(id);
  if (emails.length) await admin().from("waitlist_entries").delete().in("email", emails);
  if (slugs.length) await admin().from("sources").delete().in("slug", slugs);
});

async function stats(): Promise<Stats> {
  const { data, error } = await (await as("anon")).from("stats_public").select("*").single();
  if (error || !data) throw new Error(`stats_public: ${error?.message}`);
  return data as unknown as Stats;
}
const bySlugLabel = async (label: string) => (await stats()).per_source.find((r) => r.label === label);
const sum = (s: Stats) => s.per_source.reduce((n, r) => n + r.count, 0);

async function source(name: string, extra: { active?: boolean; is_demo?: boolean } = {}) {
  const slug = `st-${name}-${tag}`;
  slugs.push(slug);
  await admin().from("sources").insert({ slug, label: `Stats ${name} ${tag}`, ...extra });
  return { slug, label: `Stats ${name} ${tag}` };
}
async function waitlist(ref: string | null, isDemo = false) {
  const email = `rls.wl.${randomUUID().slice(0, 8)}@example.test`;
  emails.push(email);
  await admin().from("waitlist_entries").insert({ email, ref_source: ref, consent_version: "rls", is_demo: isDemo });
}
async function register(ref: string): Promise<string> {
  const { data } = await admin().auth.admin.createUser({
    email: `rls.reg.${randomUUID().slice(0, 8)}@example.test`, password: "Stats-local-pass-1!", email_confirm: true,
    user_metadata: { display_name: "Stats user", birthdate: "1994-05-05", ref_source: ref, consents: CONSENTS },
  });
  users.push(data.user!.id);
  return data.user!.id;
}

describe("stats_public / sources_public", () => {
  it("users counts Main accounts only, never teens (review L6)", async () => {
    const before = await stats();
    users.push(await withTeenSignup(() => bareTeen("stats")));
    expect((await stats()).users).toBe(before.users);
  });

  it("anon reads the totals and active, non-demo public sources; nobody writes", async () => {
    const on = await source("on");
    const off = await source("off", { active: false });
    const demo = await source("demo", { is_demo: true });
    const s = await stats();
    for (const k of ["users", "verified", "waitlist"] as const) expect(typeof s[k]).toBe("number");
    const { data } = await (await as("anon")).from("sources_public").select("slug, label").in("slug", [on.slug, off.slug, demo.slug]);
    expect(data).toEqual([on]);
    expect((await (await as("anon")).from("stats_public").insert({ users: 1 } as never)).error).not.toBeNull();
    expect((await (await as("user_main")).from("sources_public").insert({ slug: "x-y", label: "x" })).error).not.toBeNull();
  });

  it("visits, waitlist and registrations combine; below 3 folds into other", async () => {
    const src = await source("mix");
    const before = await stats();
    await admin().rpc("record_source_visit", { p_slug: src.slug });
    await waitlist(src.slug);
    expect(await bySlugLabel(src.label)).toBeUndefined();
    expect(sum(await stats())).toBe(sum(before) + 2);
    await register(src.slug);
    expect(await bySlugLabel(src.label)).toEqual({ label: src.label, count: 3 });
    const after = await stats();
    expect(after.users).toBe(before.users + 1);
    expect(after.waitlist).toBe(before.waitlist + 1);
  });

  it("demo rows never count: demo source, demo waitlist, demo profile", async () => {
    const demo = await source("demo2", { is_demo: true });
    const before = await stats();
    for (let i = 0; i < 3; i++) await admin().rpc("record_source_visit", { p_slug: demo.slug });
    await waitlist(demo.slug, true);
    await waitlist(null, true);
    const u = await freshUser("stats");
    users.push(u.id);
    await admin().from("verifications").insert({ user_id: u.id, verified: true, verified_at: new Date().toISOString(), method: "manual_id" });
    const mid = await stats();
    expect([mid.users, mid.verified, mid.waitlist, sum(mid)]).toEqual([before.users + 1, before.verified + 1, before.waitlist, sum(before)]);
    await admin().from("profiles").update({ is_demo: true }).eq("id", u.id);
    const after = await stats();
    expect([after.users, after.verified]).toEqual([before.users, before.verified]);
    expect(after.per_source.some((r) => r.label === demo.label)).toBe(false);
  });
});
