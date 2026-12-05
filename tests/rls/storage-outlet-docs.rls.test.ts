import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { as } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { applyAs } from "./harness/news";
import { dropOwnedFiles } from "./harness/scam-cleanup";
import { dropAll, socialUser, socialUsers } from "./harness/social";
import { TINY_PNG } from "./harness/verification";

// outlet-docs bucket (spec data 9, AC-M4-01): private; the applicant uploads; only staff
// read and delete; the applicant, other users and anon never read it back.
let applicant: FreshUser, other: FreshUser, unverified: FreshUser;
let outlet: string, file: string;
const put = (u: FreshUser, name: string) => u.db.storage.from("outlet-docs").upload(name, TINY_PNG, { contentType: "image/png" });

beforeAll(async () => {
  [applicant, other] = await socialUsers("da", "do");
  unverified = await socialUser("du", { verified: false });
  const res = await applyAs(applicant);
  outlet = res.id;
  file = res.path;
});
afterAll(async () => {
  await dropOwnedFiles("outlet-docs", [applicant, other, unverified]);
  await dropAll([applicant, other, unverified]);
});

describe("outlet-docs storage", () => {
  it("the bucket is private: no public URL access", async () => {
    const url = applicant.db.storage.from("outlet-docs").getPublicUrl(file).data.publicUrl;
    expect((await fetch(url)).ok).toBe(false);
  });

  it("only staff download; the applicant, another user and anon cannot", async () => {
    expect((await (await as("moderator")).storage.from("outlet-docs").download(file)).error).toBeNull();
    expect((await applicant.db.storage.from("outlet-docs").download(file)).error).not.toBeNull();
    expect((await other.db.storage.from("outlet-docs").download(file)).error).not.toBeNull();
    expect((await (await as("anon")).storage.from("outlet-docs").download(file)).error).not.toBeNull();
  });

  it("nobody else uploads into an application's folder; unverified users and bad names are refused", async () => {
    expect((await put(other, `${outlet}/${crypto.randomUUID()}.png`)).error).not.toBeNull();
    expect((await put(unverified, `${crypto.randomUUID()}/${crypto.randomUUID()}.png`)).error).not.toBeNull();
    expect((await put(applicant, `bad/${crypto.randomUUID()}.png`)).error).not.toBeNull();
  });

  it("clients cannot delete; staff can", async () => {
    expect((await applicant.db.storage.from("outlet-docs").remove([file])).data ?? []).toEqual([]);
    const removed = await (await as("moderator")).storage.from("outlet-docs").remove([file]);
    expect(removed.data).toHaveLength(1);
  });
});
