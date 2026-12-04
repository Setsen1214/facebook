import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { block, dropAll, ids, socialUser, socialUsers } from "./harness/social";

// businesses RLS (AC-M2-02, AC-M2-30). Every lookup is scoped to this file's own rows:
// after an E2E run other users' businesses are visible too (that made a test flaky).
let owner: FreshUser, viewer: FreshUser, blocked: FreshUser, unverified: FreshUser;
let catId: string, inactiveCat: string;
const biz = (u: FreshUser, name: string, category = catId) =>
  u.db.from("businesses").insert({ owner_id: u.id, name, category_id: category, city: "УБ" }).select("id").single();

beforeAll(async () => {
  [owner, viewer, blocked] = await socialUsers("bo", "bv", "bx");
  unverified = await socialUser("bu", { verified: false });
  catId = (await admin().from("categories").select("id").eq("kind", "business").eq("slug", "food").single()).data!.id;
  inactiveCat = (await admin().from("categories").insert({ kind: "business", slug: `off-${owner.id.slice(0, 8)}`, name_mn: "Идэвхгүй", active: false }).select("id").single()).data!.id;
});
afterAll(async () => {
  await dropAll([owner, viewer, blocked, unverified]);
  await admin().from("categories").delete().eq("id", inactiveCat);
});

describe("businesses", () => {
  it("a verified user creates up to 3; the 4th is rejected", async () => {
    for (const n of ["Нэг", "Хоёр", "Гурав"]) expect((await biz(owner, n)).error).toBeNull();
    const fourth = await biz(owner, "Дөрөв");
    expect(fourth.error?.message).toMatch(/limit of 3/);
  });

  it("an unverified user cannot create one", async () => {
    expect((await biz(unverified, "Unverified biz")).error?.code).toBe("42501");
  });

  it("a teen cannot create one", async () => {
    const teen = await as("teen");
    const { error } = await teen.from("businesses").insert({ name: "Teen biz", category_id: catId });
    expect(error?.code).toBe("42501");
  });

  it("an inactive category cannot be chosen", async () => {
    const { error } = await biz(viewer, "Viewer biz", inactiveCat);
    expect(error?.message).toMatch(/category not available/);
  });

  it("Main users see visible businesses; blocked users and teens do not", async () => {
    const mine = ids((await owner.db.from("businesses").select("id").eq("owner_id", owner.id)).data);
    expect(ids((await viewer.db.from("businesses").select("id").eq("owner_id", owner.id)).data)).toHaveLength(3);
    await block(owner, blocked.id);
    expect(ids((await blocked.db.from("businesses").select("id").eq("owner_id", owner.id)).data)).toEqual([]);
    expect(ids((await (await as("teen")).from("businesses").select("id").in("id", mine)).data)).toEqual([]);
  });

  it("owner updates fields but not status or is_demo; others cannot update", async () => {
    const id = (await owner.db.from("businesses").select("id").eq("owner_id", owner.id).limit(1).single()).data!.id;
    expect((await owner.db.from("businesses").update({ bio: "Шинэ" }).eq("id", id)).error).toBeNull();
    expect((await owner.db.from("businesses").update({ status: "visible" }).eq("id", id)).error?.code).toBe("42501");
    expect((await owner.db.from("businesses").update({ is_demo: true }).eq("id", id)).error?.code).toBe("42501");
    expect((await viewer.db.from("businesses").update({ bio: "x" }).eq("id", id).select("id")).data).toEqual([]);
  });

  it("hidden businesses are seen by owner and staff only", async () => {
    const id = (await owner.db.from("businesses").select("id").eq("owner_id", owner.id).limit(1).single()).data!.id;
    await admin().from("businesses").update({ status: "hidden" }).eq("id", id);
    expect(ids((await viewer.db.from("businesses").select("id").eq("id", id)).data)).toEqual([]);
    expect(ids((await owner.db.from("businesses").select("id").eq("id", id)).data)).toEqual([id]);
    expect(ids((await (await as("moderator")).from("businesses").select("id").eq("id", id)).data)).toEqual([id]);
  });

  it("categories are readable, not writable, by users", async () => {
    expect(((await viewer.db.from("categories").select("id")).data ?? []).length).toBeGreaterThan(0);
    expect((await viewer.db.from("categories").insert({ kind: "business", slug: "x-y", name_mn: "Шинэ" })).error?.code).toBe("42501");
  });
});
