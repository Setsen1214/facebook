import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as } from "./harness/as";
import { clearDemo, demoTotal, seedDemo } from "./harness/demo";
import { dropUser, type FreshUser } from "./harness/fresh";
import { dropAll, socialUser } from "./harness/social";
import { CONSENTS } from "./harness/users";

// Demo exclusion (T-M6-26, AC-M6-17, AC-M6-22): the full demo seed plus a demo invite join
// and a demo waitlist entry change nothing in /stats, the dashboard, metrics_daily (today,
// yesterday, 7 days ago) or invite counts; the same rows as real data do count.
type Snap = Record<string, unknown>;
let hadDemo = false, owner: FreshUser, code = "";
const joiners: string[] = [], emails: string[] = [];
const DAYS = [0, 1, 7].map((d) => new Date(Date.now() + 8 * 3600_000 - d * 86_400_000).toISOString().slice(0, 10));

async function all(): Promise<Snap> {
  await admin().rpc("refresh_metrics", { p_from: DAYS[2], p_to: DAYS[0] });
  const stats = (await admin().from("stats_public").select("users, verified, waitlist, per_source").single()).data;
  const dash = (await (await as("moderator")).rpc("admin_metrics")).data;
  const daily = (await admin().from("metrics_daily").select("*").in("day", DAYS).order("day")).data?.map((row) => ({ ...row, refreshed_at: null }));
  const invite = (await owner.db.from("invite_stats").select("joined").eq("code", code).single()).data;
  expect(stats && dash && invite).toBeTruthy();
  expect(daily).toHaveLength(3);
  return { stats, dash, daily, invite };
}

async function join(demo: boolean) {
  const { data } = await admin().auth.admin.createUser({
    email: `rls.m6.dx.${randomUUID().slice(0, 8)}@example.test`, password: "Demo-excl-local-1!", email_confirm: true,
    user_metadata: { display_name: "Нэгдэгч", birthdate: "1992-02-02", consents: CONSENTS, ref_source: code },
  });
  joiners.push(data.user!.id);
  if (demo) await admin().from("profiles").update({ is_demo: true }).eq("id", data.user!.id);
}

async function waitlist(demo: boolean) {
  const email = `rls.m6.dx.${randomUUID().slice(0, 8)}@example.test`;
  emails.push(email);
  const { error } = await admin().from("waitlist_entries").insert({ email, consent_version: "test", is_demo: demo });
  if (error) throw new Error(`waitlist: ${error.message}`);
}

beforeAll(async () => {
  hadDemo = (await demoTotal()) > 0;
  owner = await socialUser("dxo");
  await as("moderator"); // creates the staff persona now, so it is in both snapshots
  code = (await owner.db.rpc("create_invite")).data as string;
}, 60_000);
afterAll(async () => {
  await admin().from("waitlist_entries").delete().in("email", emails);
  for (const id of joiners) await dropUser(id);
  await admin().from("sources").delete().eq("slug", code);
  await dropAll([owner]);
  if (!hadDemo) await clearDemo();
  await admin().rpc("refresh_metrics", {});
}, 180_000);

describe("demo exclusion", () => {
  it("demo seed, demo join and demo waitlist entry change no number", async () => {
    const before = await all();
    if (!hadDemo) expect(await seedDemo()).toBe(0);
    await join(true);
    await waitlist(true);
    expect(await all()).toEqual(before);
  }, 180_000);

  it("the same rows as real data do count", async () => {
    const before = await all() as { stats: { users: number; waitlist: number }; invite: { joined: number } };
    await join(false);
    await waitlist(false);
    const after = await all() as typeof before;
    expect(after.stats.users - before.stats.users).toBe(1);
    expect(after.stats.waitlist - before.stats.waitlist).toBe(1);
    expect(after.invite.joined - before.invite.joined).toBe(1);
  });
});
