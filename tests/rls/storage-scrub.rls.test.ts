import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import type { FreshUser } from "./harness/fresh";
import { submitScam } from "./harness/market";
import { applyAs } from "./harness/news";
import { dropOwnedFiles, dropScamData } from "./harness/scam-cleanup";
import { dropAll, socialUsers } from "./harness/social";
import { TINY_PNG } from "./harness/verification";

// user_storage_objects(uid) (spec data 10.5, TODO ANON_STORAGE_OUTLET_DOCS): the anonymize
// cron removes every object of the user in every bucket (avatars, media-public, outlet-docs
// certificates, scam evidence of reports not upheld, own folders), never another user's
// objects and never evidence of an upheld report.
let u: FreshUser, other: FreshUser;
let avatar: string, media: string, cert: string, openEv: string, upheldEv: string, otherAvatar: string;
type Obj = { bucket: string; path: string };
const list = async (id: string) => ((await admin().rpc("user_storage_objects", { p_uid: id })).data ?? []) as Obj[];
const evidence = async (report: string) =>
  (await admin().from("scam_evidence").select("path").eq("report_id", report).single()).data!.path;

beforeAll(async () => {
  [u, other] = await socialUsers("scr", "sco");
  avatar = `${u.id}/${randomUUID()}.webp`;
  otherAvatar = `${other.id}/${randomUUID()}.webp`;
  media = `posts/${u.id}/${randomUUID()}.webp`;
  await u.db.storage.from("avatars").upload(avatar, TINY_PNG, { contentType: "image/png" });
  await other.db.storage.from("avatars").upload(otherAvatar, TINY_PNG, { contentType: "image/png" });
  await u.db.storage.from("media-public").upload(media, TINY_PNG, { contentType: "image/png" });
  cert = (await applyAs(u)).path;
  const [open, upheld] = [(await submitScam(u)).data!, (await submitScam(u)).data!];
  [openEv, upheldEv] = [await evidence(open), await evidence(upheld)];
  await admin().from("scam_reports").update({ status: "upheld" }).eq("id", upheld);
});
afterAll(async () => {
  await dropScamData([u, other]);
  await dropOwnedFiles("outlet-docs", [u]);
  await admin().storage.from("avatars").remove([avatar, otherAvatar]);
  await admin().storage.from("media-public").remove([media]);
  await dropAll([u, other]);
});

describe("user_storage_objects", () => {
  it("lists the user's objects in every bucket, except upheld evidence and others' files", async () => {
    const got = await list(u.id);
    expect(got).toEqual(expect.arrayContaining([
      { bucket: "avatars", path: avatar }, { bucket: "media-public", path: media },
      { bucket: "outlet-docs", path: cert }, { bucket: "scam-evidence", path: openEv },
    ]));
    expect(got).not.toContainEqual({ bucket: "scam-evidence", path: upheldEv });
    expect(got.some((o) => o.path === otherAvatar)).toBe(false);
  });

  it("removing the listed objects leaves nothing of the user but upheld evidence", async () => {
    const byBucket = new Map<string, string[]>();
    for (const o of await list(u.id)) byBucket.set(o.bucket, [...(byBucket.get(o.bucket) ?? []), o.path]);
    for (const [bucket, paths] of byBucket) expect((await admin().storage.from(bucket).remove(paths)).error).toBeNull();
    expect(await list(u.id)).toEqual([]);
    expect((await admin().storage.from("scam-evidence").download(upheldEv)).error).toBeNull();
    expect((await admin().storage.from("avatars").download(otherAvatar)).error).toBeNull();
  });

  it("clients cannot call it", async () => {
    expect((await u.db.rpc("user_storage_objects", { p_uid: u.id })).error).not.toBeNull();
  });
});
