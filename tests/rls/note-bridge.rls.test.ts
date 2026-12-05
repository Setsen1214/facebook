import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FreshUser } from "./harness/fresh";
import { approvedOutlet, articleAs, cluster, dropClusters, noteAs, rate } from "./harness/news";
import { dropAll, ids, socialUser, socialUsers } from "./harness/social";

// note_bridge_status fixtures (spec data 10.4, AC-M4-07): one-sided helpful ratings never
// show a note; 3+ helpful and 60%+ helpful in both clusters do; unclustered raters do not count.
let owner: FreshUser, author: FreshUser, reader: FreshUser;
let a: readonly FreshUser[], b: readonly FreshUser[], loose: readonly FreshUser[];
let article: string;

beforeAll(async () => {
  [owner, author] = await socialUsers("bo", "ba");
  reader = await socialUser("bu", { verified: false });
  a = await socialUsers("b0a", "b0b", "b0c", "b0d");
  b = await socialUsers("b1a", "b1b", "b1c", "b1d");
  loose = await socialUsers("bxa", "bxb", "bxc");
  await cluster([...a.map((u) => ({ id: u.id, cluster: 0 as const })), ...b.map((u) => ({ id: u.id, cluster: 1 as const }))]);
  article = await articleAs(owner, await approvedOutlet(owner));
});
afterAll(async () => {
  await dropClusters([...a, ...b].map((u) => u.id));
  await dropAll([owner, author, reader, ...a, ...b, ...loose]);
});

const status = async (note: string) => (await author.db.rpc("note_bridge_status", { p_note: note })).data;

describe("note_bridge_status", () => {
  it("helpful ratings from one cluster only: needs_more, and readers do not see it", async () => {
    const note = await noteAs(author, article);
    for (const u of [...a, ...loose]) await rate(u, note, true);
    expect(await status(note)).toBe("needs_more");
    expect((await reader.db.from("context_notes").select("id").eq("id", note)).data).toEqual([]);
  });

  it("3+ helpful and 60%+ in both clusters: shown, and every reader sees it", async () => {
    const note = await noteAs(author, await articleAs(owner, (await approvedOutlet(owner))));
    for (const u of a.slice(0, 3)) await rate(u, note, true);
    for (const u of b.slice(0, 2)) await rate(u, note, true);
    expect(await status(note)).toBe("needs_more");
    await rate(b[2]!, note, true);
    await rate(b[3]!, note, false);
    expect(await status(note)).toBe("shown");
    expect(ids((await reader.db.from("context_notes").select("id").eq("id", note)).data)).toEqual([note]);
  });

  it("under 60% helpful in one cluster is not shown; 10+ ratings without bridging is hidden", async () => {
    const note = await noteAs(author, await articleAs(owner, await approvedOutlet(owner)));
    for (const u of a.slice(0, 3)) await rate(u, note, true);
    await rate(a[3]!, note, false);
    for (const u of b.slice(0, 3)) await rate(u, note, true);
    await rate(b[3]!, note, false);
    expect(await status(note)).toBe("shown");
    await rate(b[2]!, note, false);
    expect(await status(note)).toBe("needs_more");
    for (const u of loose) await rate(u, note, false);
    expect(await status(note)).toBe("hidden");
  });
});
