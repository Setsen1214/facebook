import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { approvedOutlet, articleAs, publish } from "./harness/news";
import { dropAll, socialUsers } from "./harness/social";

// article_sources RLS (AC-M4-03): 1-10 http/https sources at publish, written only by
// publish_article(); javascript: and data: URLs rejected; visible with the article.
let owner: FreshUser, reader: FreshUser;
let outlet: string;
const src = (url: string) => [{ label: "Эх сурвалж", url }];

beforeAll(async () => {
  [owner, reader] = await socialUsers("so", "sr");
  outlet = await approvedOutlet(owner);
});
afterAll(() => dropAll([owner, reader]));

describe("article_sources", () => {
  it("needs 1-10 sources with a label", async () => {
    expect((await publish(owner, outlet, [])).error?.code).toBe("22023");
    const eleven = Array.from({ length: 11 }, (_, i) => ({ label: `S${i}`, url: `https://example.mn/${i}` }));
    expect((await publish(owner, outlet, eleven)).error?.code).toBe("22023");
    expect((await publish(owner, outlet, eleven.slice(0, 10))).error).toBeNull();
    expect((await publish(owner, outlet, [{ label: " ", url: "https://example.mn" }])).error?.code).toBe("22023");
  });

  it("rejects javascript:, data:, ftp: and malformed URLs", async () => {
    for (const url of ["javascript:alert(1)", "data:text/html,<b>x</b>", "ftp://example.mn/a", "https://", "http:// space.mn", "example.mn"]) {
      expect((await publish(owner, outlet, src(url))).error?.code, url).toBe("22023");
    }
    expect((await publish(owner, outlet, src("HTTP://Example.mn/a?b=1#c"))).error).toBeNull();
  });

  it("the table check also rejects a bad URL written by the service role", async () => {
    const id = await articleAs(owner, outlet);
    expect((await admin().from("article_sources").insert({ article_id: id, label: "x", url: "javascript:alert(1)" })).error?.code).toBe("23514");
  });

  it("no client insert; sources are visible with the article only", async () => {
    const id = await articleAs(owner, outlet);
    expect((await owner.db.from("article_sources").insert({ article_id: id, label: "Нэмэлт", url: "https://example.mn" })).error?.code).toBe("42501");
    expect((await reader.db.from("article_sources").select("url").eq("article_id", id)).data).toEqual([{ url: "https://example.mn/stat" }]);
    expect((await (await as("anon")).from("article_sources").select("url").eq("article_id", id)).data ?? []).toEqual([]);
    await (await as("moderator")).rpc("moderate_content", { p_target_type: "article", p_target_id: id, p_action: "hide", p_reason: "Шалгаж байна" });
    expect((await reader.db.from("article_sources").select("url").eq("article_id", id)).data).toEqual([]);
  });
});
