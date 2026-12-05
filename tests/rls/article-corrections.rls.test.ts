import { createHash } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { approvedOutlet, articleAs } from "./harness/news";
import { dropAll, socialUsers } from "./harness/social";

// article_corrections RLS (AC-M4-04): every edit after publish needs a summary and writes a
// correction; the publish date never changes; corrections are readable and permanent.
let owner: FreshUser, reader: FreshUser;
let outlet: string;

beforeAll(async () => {
  [owner, reader] = await socialUsers("co", "cr");
  outlet = await approvedOutlet(owner);
});
afterAll(() => dropAll([owner, reader]));

const edit = (u: FreshUser, id: string, summary: string, title = "Засварласан гарчиг") =>
  u.db.rpc("edit_article", { p_id: id, p_title: title, p_body: "", p_summary: summary });

describe("article_corrections", () => {
  it("an edit needs a 10-500 character summary; only writers of the outlet edit", async () => {
    const id = await articleAs(owner, outlet);
    expect((await edit(owner, id, "богино")).error?.code).toBe("22023");
    expect((await edit(reader, id, "Тоо баримтыг зассан.")).error?.code).toBe("42501");
    expect((await edit(owner, crypto.randomUUID(), "Тоо баримтыг зассан.")).error?.code).toBe("P0002");
  });

  it("an edit writes a correction with the old text hash; the publish date is unchanged", async () => {
    const id = await articleAs(owner, outlet, "Анхны гарчиг");
    const before = (await admin().from("articles").select("title, body, published_at").eq("id", id).single()).data!;
    expect((await edit(owner, id, "Гарчгийн алдааг зассан.")).error).toBeNull();
    expect((await edit(owner, id, "Хоёр дахь засвар хийв.", "Гурав дахь гарчиг")).error).toBeNull();
    const after = (await admin().from("articles").select("title, body, published_at").eq("id", id).single()).data!;
    expect(after.published_at).toBe(before.published_at);
    expect(after.title).toBe("Гурав дахь гарчиг");
    expect(after.body).toBe(before.body);
    const rows = (await reader.db.from("article_corrections").select("summary, before_hash, corrected_at")
      .eq("article_id", id).order("corrected_at", { ascending: false })).data!;
    expect(rows.map((r) => r.summary)).toEqual(["Хоёр дахь засвар хийв.", "Гарчгийн алдааг зассан."]);
    const hash = createHash("sha256").update(`${before.title}\n${before.body}`, "utf8").digest("hex");
    expect(rows[1]!.before_hash).toBe(hash);
  });

  it("nobody inserts, edits or deletes corrections, not even the outlet; anon reads nothing", async () => {
    const id = await articleAs(owner, outlet);
    await edit(owner, id, "Эх сурвалжийн нэрийг зассан.");
    const row = (await admin().from("article_corrections").select("id").eq("article_id", id).single()).data!;
    const fake = { article_id: id, editor_id: owner.id, summary: "Хуурамч засвар оруулав.", before_hash: "0".repeat(64) };
    expect((await owner.db.from("article_corrections").insert(fake)).error?.code).toBe("42501");
    expect((await owner.db.from("article_corrections").update({ summary: "Өөрчилсөн тайлбар." }).eq("id", row.id)).error?.code).toBe("42501");
    await owner.db.from("article_corrections").delete().eq("id", row.id);
    await (await as("moderator")).from("article_corrections").delete().eq("id", row.id);
    expect((await admin().from("article_corrections").select("id").eq("id", row.id)).data).toHaveLength(1);
    expect((await admin().from("article_corrections").update({ summary: "Сервисээр өөрчлөх." }).eq("id", row.id)).error?.message).toMatch(/cannot be changed/);
    expect((await (await as("anon")).from("article_corrections").select("id").eq("article_id", id)).data ?? []).toEqual([]);
  });
});
