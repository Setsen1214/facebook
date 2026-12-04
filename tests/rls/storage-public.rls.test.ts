import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { as } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { dropAll, socialUser, socialUsers } from "./harness/social";
import { TINY_PNG } from "./harness/verification";

// avatars, media-public, dm-media storage policies (spec data 9, AC-M2-04, AC-M2-23).
let a: FreshUser, b: FreshUser, c: FreshUser, unverified: FreshUser;
let conv: string;
const uuid = () => crypto.randomUUID();
const put = (u: FreshUser, bucket: string, name: string) =>
  u.db.storage.from(bucket).upload(name, TINY_PNG, { contentType: "image/png" });

beforeAll(async () => {
  [a, b, c] = await socialUsers("ta", "tb", "tc");
  unverified = await socialUser("tu", { verified: false });
  conv = (await a.db.rpc("open_conversation", { p_other: b.id })).data as string;
});
afterAll(() => dropAll([a, b, c, unverified]));

describe("avatars", () => {
  it("owner uploads into own folder; not into another folder", async () => {
    expect((await put(unverified, "avatars", `${unverified.id}/${uuid()}.png`)).error).toBeNull();
    expect((await put(a, "avatars", `${b.id}/${uuid()}.png`)).error).not.toBeNull();
  });

  it("only the owner lists and deletes own avatars", async () => {
    const name = `${a.id}/${uuid()}.png`;
    await put(a, "avatars", name);
    expect((await b.db.storage.from("avatars").list(a.id)).data).toEqual([]);
    expect((await b.db.storage.from("avatars").remove([name])).data).toEqual([]);
    expect((await a.db.storage.from("avatars").remove([name])).data).toHaveLength(1);
  });
});

describe("media-public", () => {
  it("verified owner uploads posts/<uid>/; unverified, teen and other folders are denied", async () => {
    const name = `posts/${a.id}/${uuid()}.png`;
    expect((await put(a, "media-public", name)).error).toBeNull();
    expect((await put(unverified, "media-public", `posts/${unverified.id}/${uuid()}.png`)).error).not.toBeNull();
    expect((await put(a, "media-public", `posts/${b.id}/${uuid()}.png`)).error).not.toBeNull();
    expect((await put(a, "media-public", `secret/${a.id}/${uuid()}.png`)).error).not.toBeNull();
    const teen = await as("teen");
    const { data: { user } = { user: null } } = await teen.auth.getUser();
    expect((await teen.storage.from("media-public").upload(`posts/${user?.id}/${uuid()}.png`, TINY_PNG, { contentType: "image/png" })).error).not.toBeNull();
  });

  it("another user cannot delete the object; the owner can", async () => {
    const name = `posts/${a.id}/${uuid()}.png`;
    await put(a, "media-public", name);
    expect((await b.db.storage.from("media-public").remove([name])).data).toEqual([]);
    expect((await a.db.storage.from("media-public").remove([name])).data).toHaveLength(1);
  });
});

describe("dm-media", () => {
  it("participants upload and read; others cannot", async () => {
    const name = `${conv}/${uuid()}.png`;
    expect((await put(a, "dm-media", name)).error).toBeNull();
    expect((await b.db.storage.from("dm-media").download(name)).error).toBeNull();
    expect((await c.db.storage.from("dm-media").download(name)).error).not.toBeNull();
    expect((await (await as("moderator")).storage.from("dm-media").download(name)).error).not.toBeNull();
    expect((await put(c, "dm-media", `${conv}/${uuid()}.png`)).error).not.toBeNull();
  });
});
