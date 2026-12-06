import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { as } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { dropAll, socialUser } from "./harness/social";
import { teenFlagForFile } from "./harness/teen-flag";
import { buildTeenWorld, worldUsers, type TeenWorld } from "./harness/teen-world";
import { dropTeenRetained } from "./harness/teen-retained";

// Review fix L1: nobody can probe the teen graph through helper RPCs. Viewer-style helpers
// answer false when a non-staff caller passes someone else; uuid-only helpers are not
// callable by authenticated users at all. Staff at aal2 still get real answers.
teenFlagForFile();
let w: TeenWorld, adult: FreshUser;

beforeAll(async () => {
  adult = await socialUser("probe");
  w = await buildTeenWorld("prb");
});
afterAll(async () => {
  await dropAll([adult, ...worldUsers(w)]);
  await dropTeenRetained([w.conv]);
});

const post = (viewer: string, author: string) => ({ p_viewer: viewer, p_author: author, p_group: null as unknown as string, p_status: "visible" });

describe("teen helper probes", () => {
  it("viewer helpers are false for someone else's viewer id", async () => {
    for (const u of [adult, w.c]) {
      expect((await u.db.rpc("teen_profile_visible", { p_viewer: w.a.id, p_target: w.b.id })).data).toBe(false);
      expect((await u.db.rpc("teen_post_visible", post(w.b.id, w.a.id))).data).toBe(false);
      expect((await u.db.rpc("is_parent_of", { p_parent: w.parentA.id, p_teen: w.a.id })).data).toBe(false);
      expect((await u.db.rpc("teen_can_dm", { p_a: w.a.id, p_b: w.b.id })).data).toBe(false);
    }
  });

  it("the same helpers still answer for the caller's own id", async () => {
    expect((await w.a.db.rpc("teen_profile_visible", { p_viewer: w.a.id, p_target: w.b.id })).data).toBe(true);
    expect((await w.b.db.rpc("teen_post_visible", post(w.b.id, w.a.id))).data).toBe(true);
    expect((await w.parentA.db.rpc("is_parent_of", { p_parent: w.parentA.id, p_teen: w.a.id })).data).toBe(true);
    expect((await w.a.db.rpc("is_parent_of", { p_parent: w.parentA.id, p_teen: w.a.id })).data).toBe(true);
  });

  it("staff at aal2 get real answers", async () => {
    const mod = await as("moderator");
    expect((await mod.rpc("is_parent_of", { p_parent: w.parentA.id, p_teen: w.a.id })).data).toBe(true);
  });

  it("block and group helpers are false for other people's ids (review N5)", async () => {
    for (const u of [adult, w.b]) {
      expect((await u.db.rpc("teen_blocked_between", { p_a: w.a.id, p_b: w.c.id })).data).toBe(false);
    }
    for (const u of [adult, w.c]) {
      expect((await u.db.rpc("is_teen_group_member", { p_uid: w.b.id, p_group: w.group })).data).toBe(false);
    }
  });

  it("block and group helpers answer for the caller and for staff (review N5)", async () => {
    expect((await w.a.db.rpc("teen_blocked_between", { p_a: w.a.id, p_b: w.c.id })).data).toBe(true);
    expect((await w.c.db.rpc("teen_blocked_between", { p_a: w.a.id, p_b: w.c.id })).data).toBe(true);
    expect((await w.b.db.rpc("is_teen_group_member", { p_uid: w.b.id, p_group: w.group })).data).toBe(true);
    const mod = await as("moderator");
    expect((await mod.rpc("teen_blocked_between", { p_a: w.a.id, p_b: w.c.id })).data).toBe(true);
    expect((await mod.rpc("is_teen_group_member", { p_uid: w.b.id, p_group: w.group })).data).toBe(true);
  });

  it("uuid-only helpers are not callable by users", async () => {
    for (const u of [adult, w.a]) {
      expect((await u.db.rpc("teen_can_see", { p_viewer: w.a.id, p_target: w.b.id })).error).not.toBeNull();
      expect((await u.db.rpc("teen_are_friends", { p_a: w.a.id, p_b: w.b.id })).error).not.toBeNull();
      expect((await u.db.rpc("is_teen_account", { p_uid: w.b.id })).error).not.toBeNull();
      expect((await u.db.rpc("is_teen_approved", { p_uid: w.b.id })).error).not.toBeNull();
    }
  });

  it("teen_can_block answers only for a teen-space caller", async () => {
    expect((await adult.db.rpc("teen_can_block", { p_blocked: w.b.id })).data).toBe(false);
    expect((await w.a.db.rpc("teen_can_block", { p_blocked: w.b.id })).data).toBe(true);
  });
});
