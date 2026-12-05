import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { approvedOutlet, articleAs, noteAs, noteInsert } from "./harness/news";
import { dropAll, ids, socialUser, socialUsers } from "./harness/social";

// context_notes RLS (AC-M4-06, AC-M4-07, AC-X-01): verified users add one note per
// article; a note not yet shown is readable by its author, verified raters and staff only.
let owner: FreshUser, writer: FreshUser, rater: FreshUser, unverified: FreshUser;
let article: string;

beforeAll(async () => {
  [owner, writer, rater] = await socialUsers("no", "nw", "nr");
  unverified = await socialUser("nu", { verified: false });
  article = await articleAs(owner, await approvedOutlet(owner));
});
afterAll(() => dropAll([owner, writer, rater, unverified]));

describe("context_notes", () => {
  it("a verified user adds one note per article; unverified, teen and anon cannot", async () => {
    expect((await noteInsert(writer, article)).error).toBeNull();
    expect((await noteInsert(writer, article)).error?.code).toBe("23505");
    expect((await noteInsert(unverified, article)).error?.code).toBe("42501");
    const row = { article_id: article, body: "Өсвөр насны хэрэглэгчийн тэмдэглэл байна." };
    expect((await (await as("teen")).from("context_notes").insert(row)).error?.code).toBe("42501");
    expect((await (await as("anon")).from("context_notes").insert(row)).error).not.toBeNull();
  });

  it("body length is 20-800; status is never set by the client", async () => {
    expect((await noteInsert(rater, article, "богино")).error).not.toBeNull();
    expect((await noteInsert(rater, article, "ү".repeat(801))).error).not.toBeNull();
    const r = await rater.db.from("context_notes").insert({ article_id: article, author_id: rater.id, body: "Статустай оруулах оролдлого байна.", status: "hidden" });
    expect(r.error?.code).toBe("42501");
  });

  it("a needs-more note: author, verified raters and staff read it; unverified readers and anon do not", async () => {
    const id = (await admin().from("context_notes").select("id").eq("author_id", writer.id).single()).data!.id;
    expect((await writer.db.rpc("note_bridge_status", { p_note: id })).data).toBe("needs_more");
    expect(ids((await writer.db.from("context_notes").select("id").eq("id", id)).data)).toEqual([id]);
    expect(ids((await rater.db.from("context_notes").select("id").eq("id", id)).data)).toEqual([id]);
    expect(ids((await (await as("moderator")).from("context_notes").select("id").eq("id", id)).data)).toEqual([id]);
    expect((await unverified.db.from("context_notes").select("id").eq("id", id)).data).toEqual([]);
    expect((await (await as("anon")).from("context_notes").select("id").eq("id", id)).data ?? []).toEqual([]);
  });

  it("no client update or delete; staff hide labels the note, nothing is deleted", async () => {
    const id = await noteAs(owner, article);
    expect((await owner.db.from("context_notes").update({ body: "Өөрчилсөн тэмдэглэлийн бие хэсэг." }).eq("id", id)).error?.code).toBe("42501");
    await owner.db.from("context_notes").delete().eq("id", id);
    const mod = await as("moderator");
    expect((await mod.rpc("moderate_content", { p_target_type: "note", p_target_id: id, p_action: "remove", p_reason: "Хэрэггүй" })).error).toBeNull();
    expect((await admin().from("context_notes").select("status").eq("id", id).single()).data?.status).toBe("hidden");
    expect((await rater.db.from("context_notes").select("id").eq("id", id)).data).toEqual([]);
    expect(ids((await owner.db.from("context_notes").select("id").eq("id", id)).data)).toEqual([id]);
  });
});
