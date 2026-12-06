import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { dropAll, socialUser } from "./harness/social";
import { approvedTeen, teenUser } from "./harness/teen";
import { teenFlagForFile } from "./harness/teen-flag";

// AC-M5-04, AC-M5-09, AC-M5-12: approved teens create groups that stay pending until staff
// approve with a reason (audited); then approved teens find and join them when allowed.
// Members see members; the linked parent sees the teen's memberships only; adults nothing.
teenFlagForFile();
let a: FreshUser, pa: FreshUser, b: FreshUser, c: FreshUser, pending: FreshUser, adult: FreshUser;
let group: string;
const see = (u: FreshUser) => u.db.from("teen_groups").select("id, status").eq("id", group);
const join = (u: FreshUser) => u.db.from("teen_group_members").insert({ group_id: group, user_id: u.id });

beforeAll(async () => {
  ({ teen: a, parent: pa } = await approvedTeen("tga"));
  ({ teen: b } = await approvedTeen("tgb"));
  ({ teen: c } = await approvedTeen("tgc"));
  pending = await teenUser("tgpe");
  adult = await socialUser("tgad");
});
afterAll(() => dropAll([a, pa, b, c, pending, adult]));

describe("teen groups", () => {
  it("an unapproved teen cannot create a group; status cannot be chosen", async () => {
    expect((await pending.db.from("teen_groups").insert({ name: "Сагс", kind: "hobby", created_by: pending.id })).error).not.toBeNull();
    expect((await a.db.from("teen_groups").insert({ name: "Сагс", kind: "hobby", created_by: a.id, status: "active" })).error?.code).toBe("42501");
  });

  it("a new group is pending: visible to its creator (owner) and staff only", async () => {
    const r = await a.db.from("teen_groups").insert({ name: "Математик", kind: "homework", created_by: a.id }).select("id, status").single();
    expect(r.data?.status).toBe("pending");
    group = r.data!.id;
    expect((await a.db.from("teen_group_members").select("role").eq("group_id", group)).data).toEqual([{ role: "owner" }]);
    expect((await see(b)).data).toEqual([]);
    expect((await join(b)).error).not.toBeNull();
    expect((await (await as("moderator")).from("teen_groups").select("id").eq("id", group)).data).toHaveLength(1);
  });

  it("staff approve with a reason only; the decision is audited", async () => {
    expect((await a.db.rpc("decide_teen_content", { p_type: "group", p_id: group, p_decision: "approve", p_reason: "ok" })).error).not.toBeNull();
    const mod = await as("moderator");
    expect((await mod.rpc("decide_teen_content", { p_type: "group", p_id: group, p_decision: "approve", p_reason: " " })).error).not.toBeNull();
    expect((await mod.rpc("decide_teen_content", { p_type: "group", p_id: group, p_decision: "approve", p_reason: "Зөв" })).error).toBeNull();
    const audit = await admin().from("admin_audit_log").select("action").eq("target_id", group);
    expect(audit.data?.map((x) => x.action)).toContain("teen_content_decided");
  });

  it("approved teens see and join the active group; members see members", async () => {
    expect((await see(b)).data).toEqual([{ id: group, status: "active" }]);
    expect((await join(b)).error).toBeNull();
    expect((await b.db.from("teen_group_members").select("user_id").eq("group_id", group)).data).toHaveLength(2);
    expect((await c.db.from("teen_group_members").select("user_id").eq("group_id", group)).data).toEqual([]);
  });

  it("joining is refused when the settings forbid it, and for unapproved teens", async () => {
    await admin().from("teen_settings").update({ group_join_allowed: false }).eq("teen_id", c.id);
    expect((await join(c)).error).not.toBeNull();
    expect((await join(pending)).error).not.toBeNull();
  });

  it("the parent sees the teen's membership, not the group; adults see nothing", async () => {
    expect((await pa.db.from("teen_group_members").select("group_id").eq("user_id", a.id)).data).toEqual([{ group_id: group }]);
    expect((await pa.db.from("teen_group_members").select("user_id").eq("user_id", b.id)).data).toEqual([]);
    expect((await see(pa)).data).toEqual([]);
    expect((await see(adult)).data).toEqual([]);
    expect((await adult.db.from("teen_group_members").select("user_id")).data).toEqual([]);
  });

  it("parent_overview lists friends and groups by name only for the linked parent", async () => {
    const o = (await pa.db.rpc("parent_overview", { p_teen: a.id })).data as { groups: { id: string }[] };
    expect(o.groups.map((g) => g.id)).toContain(group);
    expect((await adult.db.rpc("parent_overview", { p_teen: a.id })).error?.message).toContain("not_allowed");
  });

  it("a member leaves", async () => {
    expect((await b.db.from("teen_group_members").delete().eq("group_id", group).eq("user_id", b.id).select()).data).toHaveLength(1);
  });
});
