import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin, anon } from "./harness/admin";
import { as } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { dropAll, socialUser } from "./harness/social";
import { teenUser } from "./harness/teen";
import { setTeenFlag } from "./harness/teen-flag";
import { buildTeenWorld, TINY_WEBP, worldUsers, type TeenWorld } from "./harness/teen-world";
import { dropTeenRetained } from "./harness/teen-retained";

// AC-M5-20: teen-media is private; teens read images of posts they can see and avatars of
// teens they can see; Main users, the parent and anon read nothing; uploads only into the
// owner's folder, WebP only.
let w: TeenWorld, adult: FreshUser;
const dl = (db: FreshUser["db"], path: string) => db.storage.from("teen-media").download(path);

beforeAll(async () => {
  adult = await socialUser("smad");
  await setTeenFlag(true);
  w = await buildTeenWorld("stm");
});
afterAll(async () => {
  await admin().storage.from("teen-media").remove([w.mediaPath]);
  await setTeenFlag(false);
  await dropAll([adult, ...worldUsers(w)]);
  await dropTeenRetained([w.conv]);
});

describe("teen-media bucket", () => {
  it("is private", async () => {
    expect((await admin().storage.getBucket("teen-media")).data?.public).toBe(false);
    expect((await dl(anon(), w.mediaPath)).data).toBeNull();
  });

  it("the owner and a friend who sees the post read the image", async () => {
    expect((await dl(w.a.db, w.mediaPath)).data).not.toBeNull();
    expect((await dl(w.b.db, w.mediaPath)).data).not.toBeNull();
  });

  it("a blocked teen, adults (verified or not) and the parent read nothing", async () => {
    for (const db of [w.c.db, adult.db, w.parentA.db]) expect((await dl(db, w.mediaPath)).data).toBeNull();
    expect((await (await as("user_main_verified")).storage.from("teen-media").download(w.mediaPath)).data).toBeNull();
  });

  it("an avatar is readable by teens who can see the profile", async () => {
    const path = `${w.b.id}/${randomUUID()}.webp`;
    expect((await w.b.db.storage.from("teen-media").upload(path, TINY_WEBP, { contentType: "image/webp" })).error).toBeNull();
    await w.b.db.from("teen_profiles").update({ avatar_path: path }).eq("user_id", w.b.id);
    expect((await dl(w.a.db, path)).data).not.toBeNull();
    expect((await dl(w.c.db, path)).data).toBeNull();
    await admin().storage.from("teen-media").remove([path]);
  });

  it("uploads go only to the owner's folder, WebP only; adults cannot upload", async () => {
    const up = (db: FreshUser["db"], path: string, type = "image/webp") =>
      db.storage.from("teen-media").upload(path, TINY_WEBP, { contentType: type });
    expect((await up(w.a.db, `${w.b.id}/${randomUUID()}.webp`)).error).not.toBeNull();
    expect((await up(w.a.db, `${w.a.id}/${randomUUID()}.png`, "image/png")).error).not.toBeNull();
    expect((await up(adult.db, `${adult.id}/${randomUUID()}.webp`)).error).not.toBeNull();
  });

  it("a teen without parent approval cannot upload (review L7)", async () => {
    const fresh = await teenUser("stmu");
    const res = await fresh.db.storage.from("teen-media").upload(`${fresh.id}/${randomUUID()}.webp`, TINY_WEBP, { contentType: "image/webp" });
    expect(res.error).not.toBeNull();
    await dropAll([fresh]);
  });
});
