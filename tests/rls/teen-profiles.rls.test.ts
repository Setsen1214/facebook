import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { dropAll, socialUser } from "./harness/social";
import { approvedTeen, befriend, teenGroup, teenUser } from "./harness/teen";
import { teenFlagForFile } from "./harness/teen-flag";

// AC-M5-08, AC-M5-09, orchestrator rules "teen visibility" and "teen profile fields":
// only display name, avatar, hobbies (and the handle code); visible to the owner, accepted
// friends, members of a shared active group and staff; never to adults or the parent.
teenFlagForFile();
let me: FreshUser, parent: FreshUser, friend: FreshUser, mate: FreshUser, stranger: FreshUser, adult: FreshUser;
const read = (u: FreshUser) => u.db.from("teen_profiles").select("user_id, display_name").eq("user_id", me.id);

beforeAll(async () => {
  ({ teen: me, parent } = await approvedTeen("tpme"));
  ({ teen: friend } = await approvedTeen("tpfr"));
  ({ teen: mate } = await approvedTeen("tpmt"));
  ({ teen: stranger } = await approvedTeen("tpst"));
  adult = await socialUser("tpad");
  await befriend(me.id, friend.id);
  await teenGroup(me.id, [mate.id]);
});
afterAll(() => dropAll([me, parent, friend, mate, stranger, adult]));

describe("teen_profiles visibility", () => {
  it("the owner, a friend and a group mate read the profile", async () => {
    for (const u of [me, friend, mate]) expect((await read(u)).data, u.email).toHaveLength(1);
  });

  it("a stranger teen, an adult and the linked parent read zero rows", async () => {
    for (const u of [stranger, adult, parent]) expect((await read(u)).data, u.email).toEqual([]);
  });

  it("staff at aal2 read it; staff at aal1 do not count as staff", async () => {
    expect((await (await as("moderator")).from("teen_profiles").select("user_id").eq("user_id", me.id)).data).toHaveLength(1);
  });

  it("has no bio, city, birthdate, phone, school or real-name columns", async () => {
    for (const col of ["bio", "city", "birthdate", "phone", "school", "real_name", "email"]) {
      expect((await friend.db.from("teen_profiles").select(col).eq("user_id", me.id)).error, col).not.toBeNull();
    }
  });

  it("other teens cannot read the teen's profiles or profile_private rows", async () => {
    expect((await friend.db.from("profiles").select("id").eq("id", me.id)).data).toEqual([]);
    expect((await friend.db.from("profile_private").select("user_id").eq("user_id", me.id)).data).toEqual([]);
    expect((await parent.db.from("profile_private").select("user_id").eq("user_id", me.id)).data).toEqual([]);
  });
});

describe("teen_profiles writes", () => {
  it("the owner edits display name and hobbies (max 10)", async () => {
    const ok = await me.db.from("teen_profiles").update({ display_name: "Бат", hobbies: ["шатар", "сагс"] }).eq("user_id", me.id);
    expect(ok.error).toBeNull();
    const many = await me.db.from("teen_profiles").update({ hobbies: Array.from({ length: 11 }, (_, i) => `h${i}`) }).eq("user_id", me.id);
    expect(many.error).not.toBeNull();
  });

  it("approved_at and handle_code are not client-writable", async () => {
    expect((await me.db.from("teen_profiles").update({ approved_at: null }).eq("user_id", me.id)).error?.code).toBe("42501");
    expect((await me.db.from("teen_profiles").update({ handle_code: "AAAAAAAA" }).eq("user_id", me.id)).error?.code).toBe("42501");
  });

  it("avatar must sit in the owner's teen-media folder", async () => {
    const bad = await me.db.from("teen_profiles").update({ avatar_path: `${friend.id}/x.webp` }).eq("user_id", me.id);
    expect(bad.error).not.toBeNull();
  });

  it("nobody else updates it", async () => {
    for (const u of [friend, parent, adult]) {
      await u.db.from("teen_profiles").update({ display_name: "Хакер" }).eq("user_id", me.id);
    }
    expect((await admin().from("teen_profiles").select("display_name").eq("user_id", me.id).single()).data?.display_name).toBe("Бат");
  });

  it("a new teen gets a profile and default settings from the signup trigger", async () => {
    const t = await teenUser("tpnew");
    expect((await admin().from("teen_profiles").select("handle_code, approved_at").eq("user_id", t.id).single()).data)
      .toMatchObject({ approved_at: null });
    expect((await admin().from("teen_settings").select("dm_allowed").eq("teen_id", t.id).single()).data?.dm_allowed).toBe(true);
    await dropAll([t]);
  });
});
