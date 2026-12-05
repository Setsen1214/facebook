import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { approvedOutlet, articleAs, noteAs, rate } from "./harness/news";
import { dropAll, socialUser, socialUsers } from "./harness/social";

// note_ratings RLS (AC-M4-06, AC-X-01): verified raters only, never the note author, one
// rating per rater (changeable); raters read only their own ratings; no client access to
// note_rater_clusters.
let owner: FreshUser, author: FreshUser, rater: FreshUser, other: FreshUser, unverified: FreshUser;
let note: string;

beforeAll(async () => {
  [owner, author, rater, other] = await socialUsers("ro", "ra", "rr", "rx");
  unverified = await socialUser("ru", { verified: false });
  note = await noteAs(author, await articleAs(owner, await approvedOutlet(owner)));
});
afterAll(() => dropAll([owner, author, rater, other, unverified]));

describe("note_ratings", () => {
  it("a verified rater rates once and may change it; the author and unverified users cannot", async () => {
    expect((await rate(rater, note, true)).error).toBeNull();
    expect((await rate(rater, note, false)).error).toBeNull();
    const rows = (await admin().from("note_ratings").select("helpful").eq("note_id", note).eq("rater_id", rater.id)).data;
    expect(rows).toEqual([{ helpful: false }]);
    expect((await rate(author, note, true)).error?.code).toBe("42501");
    expect((await rate(unverified, note, true)).error?.code).toBe("42501");
    expect((await (await as("teen")).from("note_ratings").insert({ note_id: note, helpful: true })).error?.code).toBe("42501");
  });

  it("nobody rates for someone else", async () => {
    expect((await other.db.from("note_ratings").insert({ note_id: note, rater_id: rater.id, helpful: true })).error?.code).toBe("42501");
  });

  it("raters read their own ratings only; staff read all; anon none", async () => {
    await rate(other, note, true);
    expect((await rater.db.from("note_ratings").select("rater_id").eq("note_id", note)).data).toEqual([{ rater_id: rater.id }]);
    expect((await author.db.from("note_ratings").select("id").eq("note_id", note)).data).toEqual([]);
    expect((await (await as("moderator")).from("note_ratings").select("id").eq("note_id", note)).data).toHaveLength(2);
    expect((await (await as("anon")).from("note_ratings").select("id").eq("note_id", note)).data ?? []).toEqual([]);
  });

  it("note_rater_clusters has no client access", async () => {
    expect((await rater.db.from("note_rater_clusters").select("rater_id")).error?.code).toBe("42501");
    expect((await rater.db.from("note_rater_clusters").insert({ rater_id: rater.id, cluster: 0, ratings_count: 9 })).error?.code).toBe("42501");
    expect((await rater.db.rpc("replace_note_clusters", { p_rows: [] })).error).not.toBeNull();
    expect((await rater.db.rpc("note_ratings_recent")).error).not.toBeNull();
  });
});
