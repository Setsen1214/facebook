import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin, anon } from "./harness/admin";
import type { FreshUser } from "./harness/fresh";
import { approvedOutlet } from "./harness/news";
import { dropAll, postAs, socialUser } from "./harness/social";

// Launch fix M5 (spec 6.3): demo rows are hidden while `demo_content` is off (production
// default), and visible to everyone when it is on. Owners keep their own rows.
let viewer: FreshUser, demo: FreshUser, postId: string, outletId: string;
const flag = async (on: boolean) => {
  const { error } = await admin().from("feature_flags").update({ enabled: on }).eq("name", "demo_content");
  if (error) throw new Error(error.message);
};

beforeAll(async () => {
  [viewer, demo] = [await socialUser("dmv"), await socialUser("dmd")];
  postId = await postAs(demo, "Демо нийтлэл");
  outletId = await approvedOutlet(demo);
  await admin().from("profiles").update({ is_demo: true }).eq("id", demo.id);
  await admin().from("outlets").update({ is_demo: true }).eq("id", outletId);
});
afterAll(async () => {
  await flag(false);
  await admin().from("outlets").delete().eq("id", outletId);
  await dropAll([viewer, demo]);
});

describe("demo_content flag", () => {
  it("exists as a flag (the migration creates it off)", async () => {
    const { data } = await admin().from("feature_flags").select("name").eq("name", "demo_content");
    expect(data).toHaveLength(1);
  });

  it("hides demo users, their posts and demo outlets while off", async () => {
    await flag(false);
    expect((await viewer.db.from("posts").select("id").eq("id", postId)).data).toEqual([]);
    expect((await viewer.db.from("profiles").select("id").eq("id", demo.id)).data).toEqual([]);
    expect((await viewer.db.from("outlets").select("id").eq("id", outletId)).data).toEqual([]);
  });

  it("keeps the owner's own rows visible while off", async () => {
    expect((await demo.db.from("posts").select("id").eq("id", postId)).data).toHaveLength(1);
    expect((await demo.db.from("outlets").select("id").eq("id", outletId)).data).toHaveLength(1);
  });

  it("shows them when on", async () => {
    await flag(true);
    expect((await viewer.db.from("posts").select("id").eq("id", postId)).data).toHaveLength(1);
    expect((await viewer.db.from("outlets").select("id").eq("id", outletId)).data).toHaveLength(1);
  });

  it("scam_public drops demo rows while off", async () => {
    await flag(false);
    const { data, error } = await anon().from("scam_public").select("id").eq("is_demo", true);
    expect(error).toBeNull();
    expect(data).toEqual([]);
  });

  it("outlet_docs_due is service-role only", async () => {
    const args = { p_cutoff: new Date().toISOString(), p_limit: 5 };
    expect((await viewer.db.rpc("outlet_docs_due", args)).error?.code).toBe("42501");
    expect((await admin().rpc("outlet_docs_due", args)).error).toBeNull();
  });
});
