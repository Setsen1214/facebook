import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import type { FreshUser } from "./harness/fresh";
import { block, dropAll, ids, postAs, socialUsers } from "./harness/social";

// Search (AC-M2-05, AC-M2-13): trigram typo match, hashtags, kinds, blocked, banned and
// removed excluded, minimum 2 characters, keyset pages.
let me: FreshUser, target: FreshUser, blocked: FreshUser, banned: FreshUser;
let found: string, removed: string, supplier: string, banId: string;
const NAME = "Оюунчимэг Цэрэндуламсүх";
const word = `зөгийнбал${Date.now().toString(36)}`;

beforeAll(async () => {
  [me, target, blocked, banned] = await socialUsers("sm", "st", "sb", "sx");
  for (const u of [target, blocked, banned]) await admin().from("profiles").update({ display_name: NAME }).eq("id", u.id);
  await block(me, blocked.id);
  banId = (await admin().from("user_sanctions").insert({ user_id: banned.id, kind: "ban", reason: "t" }).select("id").single()).data!.id;
  found = await postAs(target, `Шинэ ${word} #хайлт${word}`);
  supplier = await postAs(target, `${word} нийлүүлэгч`, { kind: "supplier" });
  removed = await postAs(target, `${word} removed`);
  await target.db.from("posts").update({ status: "removed" }).eq("id", removed);
  await postAs(blocked, `${word} from blocked`);
});
afterAll(async () => {
  await admin().from("user_sanctions").delete().eq("id", banId);
  await dropAll([me, target, blocked, banned]);
});

describe("search", () => {
  it("finds a person with a one-letter typo; not blocked or banned users", async () => {
    const { data, error } = await me.db.rpc("search_people", { p_q: "Оюунчимэк", p_limit: 51 });
    expect(error).toBeNull();
    const got = ids(data);
    expect(got).toContain(target.id);
    expect(got).not.toContain(blocked.id);
    expect(got).not.toContain(banned.id);
  });

  it("finds posts by text, excludes removed and blocked authors' posts", async () => {
    const got = ids((await me.db.rpc("search_posts", { p_q: word, p_limit: 51 })).data);
    expect(got.sort()).toEqual([found, supplier].sort());
  });

  it("matches #tag queries and filters by kind", async () => {
    expect(ids((await me.db.rpc("search_posts", { p_q: `#хайлт${word}` })).data)).toEqual([found]);
    expect(ids((await me.db.rpc("search_posts", { p_q: word, p_kind: "supplier" })).data)).toEqual([supplier]);
  });

  it("pages with the keyset cursor", async () => {
    const first = (await me.db.rpc("search_posts", { p_q: word, p_limit: 1 })).data!;
    const next = (await me.db.rpc("search_posts", { p_q: word, p_limit: 1, p_ts: first[0]!.created_at, p_id: first[0]!.id })).data!;
    expect(ids(first).concat(ids(next)).sort()).toEqual([found, supplier].sort());
  });

  it("finds visible businesses by name", async () => {
    const cat = (await admin().from("categories").select("id").eq("kind", "business").eq("slug", "food").single()).data!.id;
    const biz = (await target.db.from("businesses").insert({ owner_id: target.id, name: `Номин${word}`, category_id: cat }).select("id").single()).data!.id;
    expect(ids((await me.db.rpc("search_businesses", { p_q: `Номин${word}` })).data)).toEqual([biz]);
  });

  it("requires at least 2 characters", async () => {
    expect((await me.db.rpc("search_people", { p_q: "a" })).error?.code).toBe("22023");
    expect((await me.db.rpc("search_posts", { p_q: " " })).error?.code).toBe("22023");
  });
});
