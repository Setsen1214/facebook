import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin, anon } from "./harness/admin";
import { dropUser, freshUser, type FreshUser } from "./harness/fresh";
import { clearVerification, giveConsent, imageName, openDraft, submitRequest, upload } from "./harness/verification";

// id-docs storage policies (spec data 9, AC-M1-30): owner writes only into an open draft
// of their own; nobody but the service role reads; other users cannot write.
let owner: FreshUser;
let other: FreshUser;
let rid = "";

beforeAll(async () => {
  owner = await freshUser("iddocs-owner");
  other = await freshUser("iddocs-other");
  await giveConsent(owner.db, owner.id);
  rid = await openDraft(owner.db, owner.id);
});
afterAll(async () => {
  for (const u of [owner, other]) if (u) { await clearVerification(u.id); await dropUser(u.id); }
});

describe("id-docs storage", () => {
  it("the bucket is private with a 4 MB limit and image mime types", async () => {
    const { data } = await admin().storage.getBucket("id-docs");
    expect(data).toMatchObject({ public: false, file_size_limit: 4194304 });
    expect(data?.allowed_mime_types).toEqual(["image/jpeg", "image/png", "image/webp"]);
  });

  it("the owner uploads into the draft folder but cannot read it back", async () => {
    const name = imageName(owner.id, rid, "front");
    expect((await upload(owner.db, name)).error).toBeNull();
    expect((await owner.db.storage.from("id-docs").download(name)).data).toBeNull();
    expect((await owner.db.storage.from("id-docs").list(`${owner.id}/${rid}`)).data ?? []).toHaveLength(0);
    expect((await owner.db.storage.from("id-docs").createSignedUrl(name, 60)).data).toBeNull();
    const removed = await owner.db.storage.from("id-docs").remove([name]);
    expect(removed.data ?? []).toHaveLength(0);
  });

  it("wrong names, other folders and non-images are refused", async () => {
    expect((await upload(owner.db, `${owner.id}/${rid}/passport.png`)).error).not.toBeNull();
    const fakeRid = "00000000-0000-4000-8000-000000000000";
    expect((await upload(owner.db, imageName(owner.id, fakeRid, "front"))).error).not.toBeNull();
    const text = await owner.db.storage.from("id-docs")
      .upload(imageName(owner.id, rid, "selfie"), Buffer.from("hi"), { contentType: "text/plain" });
    expect(text.error).not.toBeNull();
  });

  it("another user cannot write into or read the owner's folder; anon neither", async () => {
    expect((await upload(other.db, imageName(owner.id, rid, "selfie"))).error).not.toBeNull();
    expect((await other.db.storage.from("id-docs").list(owner.id)).data ?? []).toHaveLength(0);
    expect((await upload(anon(), imageName(owner.id, rid, "selfie"))).error).not.toBeNull();
  });

  it("after submit, the owner can no longer add files to that request", async () => {
    await clearVerification(owner.id);
    const sub = await submitRequest(owner.db, owner.id, false);
    expect((await upload(owner.db, imageName(owner.id, sub.rid, "front"))).error).not.toBeNull();
  });
});
