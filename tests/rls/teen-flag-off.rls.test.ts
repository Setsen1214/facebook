import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import type { FreshUser } from "./harness/fresh";
import { dropAll } from "./harness/social";
import { approvedTeen, befriend, sha256, teenGroup } from "./harness/teen";
import { setTeenFlag, teenSignupState } from "./harness/teen-flag";
import { CONSENTS } from "./harness/users";

// AC-M5-01: with `teen_space` off every teen table rejects writes and returns no rows to
// teens; a 13-15 signup is refused in the DB and creates nothing.
let teen: FreshUser, parent: FreshUser, friend: FreshUser, fp: FreshUser;
let group: string;

beforeAll(async () => {
  await setTeenFlag(true);
  ({ teen, parent } = await approvedTeen("tfme"));
  ({ teen: friend, parent: fp } = await approvedTeen("tffr"));
  await befriend(teen.id, friend.id);
  group = await teenGroup(friend.id);
  await setTeenFlag(false);
});
afterAll(async () => {
  await setTeenFlag(false);
  await dropAll([teen, parent, friend, fp]);
});

describe("teen_space off", () => {
  it("teen tables return no rows to the teen", async () => {
    for (const t of ["teen_profiles", "teen_settings", "teen_friendships", "teen_groups", "teen_group_members", "teen_posts", "parent_links"] as const) {
      const col = t === "teen_profiles" ? "user_id" : t === "parent_links" ? "id" : "*"; // column grants
      expect((await teen.db.from(t).select(col).limit(5)).data, t).toEqual([]);
    }
  });

  it("every teen write is rejected", async () => {
    expect((await teen.db.from("teen_posts").insert({ author_id: teen.id, kind: "hobby", body: "x" })).error).not.toBeNull();
    expect((await teen.db.from("teen_groups").insert({ name: "Бүлэг", kind: "hobby", created_by: teen.id })).error).not.toBeNull();
    expect((await teen.db.from("teen_group_members").insert({ group_id: group, user_id: teen.id })).error).not.toBeNull();
    expect((await teen.db.from("teen_profiles").update({ display_name: "Off" }).eq("user_id", teen.id).select()).data ?? []).toEqual([]);
    expect((await teen.db.rpc("create_parent_link", { p_email_hash: sha256("a@b.mn"), p_token_hash: sha256(randomUUID()) })).error?.message).toContain("teen_space_off");
    expect((await teen.db.rpc("teen_request_friend", { p_handle_code: "ABCDEFGH" })).error).not.toBeNull();
    expect((await teen.db.rpc("open_teen_conversation", { p_other: friend.id })).error).not.toBeNull();
    expect((await parent.db.rpc("update_teen_settings", { p_teen: teen.id, p_dm: false })).error).not.toBeNull();
  });

  it("the parent loses access while the flag is off", async () => {
    expect((await parent.db.from("teen_settings").select("teen_id")).data).toEqual([]);
    expect((await parent.db.rpc("parent_overview", { p_teen: teen.id })).error).not.toBeNull();
  });

  it("a 13-15 signup is refused and nothing is created", async () => {
    const before = await teenSignupState();
    const email = `rls.m5.off.${randomUUID().slice(0, 8)}@example.test`;
    const res = await admin().auth.admin.createUser({
      email, password: "Teen-off-local-1!", email_confirm: true,
      user_metadata: { display_name: "Off", birthdate: "2012-05-05", consents: CONSENTS },
    });
    expect(res.error).not.toBeNull();
    const users = (await admin().auth.admin.listUsers({ page: 1, perPage: 1000 })).data.users;
    expect(users.some((u) => u.email === email)).toBe(false);
    expect((await teenSignupState()).count).toBe(before.count);
  });
});
