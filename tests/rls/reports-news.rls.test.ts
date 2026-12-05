import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { approvedOutlet, articleAs, noteAs } from "./harness/news";
import { dropAll, socialUsers } from "./harness/social";

// Reports on articles and context notes (AC-M4-10): filed by any active user, listed in the
// staff queue; upholding may hide the article or note (labels only, nothing is deleted).
let owner: FreshUser, author: FreshUser, reporter: FreshUser;
let article: string, note: string;
const report = (target_type: string, target_id: string) =>
  reporter.db.from("reports").insert({ reporter_id: reporter.id, target_type, target_id, reason: "other" }).select("id, status").single();

beforeAll(async () => {
  [owner, author, reporter] = await socialUsers("pno", "pna", "pnr");
  article = await articleAs(owner, await approvedOutlet(owner));
  note = await noteAs(author, article);
});
afterAll(async () => {
  await admin().from("reports").delete().eq("reporter_id", reporter.id);
  await dropAll([owner, author, reporter]);
});

describe("reports on news", () => {
  it("articles and notes can be reported and reach the staff queue", async () => {
    const a = await report("article", article);
    const n = await report("note", note);
    expect(a.error).toBeNull();
    expect(n.error).toBeNull();
    const mod = await as("moderator");
    const queue = (await mod.from("reports").select("id, target_type").eq("status", "open").in("id", [a.data!.id, n.data!.id])).data;
    expect(queue?.map((q) => q.target_type).sort()).toEqual(["article", "note"]);
    expect((await owner.db.from("reports").select("id").eq("id", a.data!.id)).data).toEqual([]);
  });

  it("article and note reports snapshot the content; the reporter cannot read the snapshot", async () => {
    const a = (await report("article", article)).data!;
    const n = (await report("note", note)).data!;
    const rows = (await admin().from("reports").select("id, snapshot").in("id", [a.id, n.id])).data!;
    const snap = (id: string) => rows.find((r) => r.id === id)?.snapshot as Record<string, unknown>;
    expect(snap(a.id)).toMatchObject({ author_id: owner.id });
    expect(typeof snap(a.id).title).toBe("string");
    expect(snap(n.id)).toMatchObject({ author_id: author.id, article_id: article });
    expect(typeof snap(n.id).body).toBe("string");
    expect((await reporter.db.from("reports").select("snapshot").eq("id", a.id)).error).not.toBeNull();
  });

  it("upholding with hide labels the article and the note hidden; rows stay", async () => {
    const mod = await as("moderator");
    for (const [type, id] of [["article", article], ["note", note]] as const) {
      const r = (await report(type, id)).data!;
      expect((await mod.rpc("decide_report", { p_id: r.id, p_decision: "uphold", p_reason: "Дүрэм зөрчсөн", p_content_action: "hide" })).error).toBeNull();
    }
    expect((await admin().from("articles").select("status").eq("id", article).single()).data?.status).toBe("hidden");
    expect((await admin().from("context_notes").select("status").eq("id", note).single()).data?.status).toBe("hidden");
    const actions = await admin().from("moderation_actions").select("target_type").in("target_id", [article, note]);
    expect(actions.data?.map((x) => x.target_type).sort()).toEqual(["article", "note"]);
  });
});
