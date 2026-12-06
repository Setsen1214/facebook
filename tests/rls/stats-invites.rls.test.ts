import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as } from "./harness/as";
import { dropUser, type FreshUser } from "./harness/fresh";
import { dropAll, socialUser } from "./harness/social";
import { CONSENTS } from "./harness/users";

// stats_public v2 and admin_metrics v2 (AC-M6-03, AC-M6-17): every invite source counts in
// one grouped "invites" row, never per link or per user; demo registrations never count.
// (stats-public.rls.test.ts keeps the M1 cases; it is near the file size limit.)
type Row = { label: string | null; count: number; group?: string };
type Src = { slug: string; group?: string | null; signups: number };
let owner: FreshUser;
const codes: string[] = [];
const joiners: string[] = [];

const group = async () => {
  const s = (await (await as("anon")).from("stats_public").select("per_source").single()).data!;
  return ((s.per_source as Row[]).find((r) => r.group === "invites")?.count ?? 0);
};
const dash = async () =>
  ((await (await as("moderator")).rpc("admin_metrics")).data as { per_source: Src[] }).per_source;

async function joiner(ref: string, demo = false) {
  const { data } = await admin().auth.admin.createUser({
    email: `rls.m6.st.${randomUUID().slice(0, 8)}@example.test`, password: "Join-local-1!x", email_confirm: true,
    user_metadata: { display_name: "Join", birthdate: "1990-05-05", consents: CONSENTS, ref_source: ref },
  });
  joiners.push(data.user!.id);
  if (demo) await admin().from("profiles").update({ is_demo: true }).eq("id", data.user!.id);
}

beforeAll(async () => {
  owner = await socialUser("stinv");
  for (let i = 0; i < 2; i++) codes.push((await owner.db.rpc("create_invite")).data as string);
});
afterAll(async () => {
  for (const id of joiners) await dropUser(id);
  await admin().from("sources").delete().in("slug", codes);
  await dropAll([owner]);
});

describe("invite sources in stats", () => {
  it("/stats shows one invites row with the combined count; demo joins do not count", async () => {
    const before = await group();
    await joiner(codes[0]!);
    await joiner(codes[0]!);
    await joiner(codes[1]!);
    await joiner(codes[1]!, true);
    const after = await group();
    expect(after - before).toBe(3);
    const s = (await (await as("anon")).from("stats_public").select("per_source").single()).data!;
    const rows = s.per_source as Row[];
    expect(rows.filter((r) => r.group === "invites")).toHaveLength(1);
    expect(rows.find((r) => r.group === "invites")?.label).toBeNull();
  });

  it("the dashboard has one invites entry and no per-link rows", async () => {
    const rows = await dash();
    expect(rows.filter((r) => r.group === "invites")).toHaveLength(1);
    expect(rows.some((r) => codes.includes(r.slug))).toBe(false);
    expect(rows.find((r) => r.group === "invites")!.signups).toBeGreaterThanOrEqual(3);
  });
});
