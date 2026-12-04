import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as } from "./harness/as";

// source_visits + record_source_visit (spec data 3, AC-M1-25, AC-X-01).
const slug = `visit-${randomUUID().slice(0, 8)}`;
let sourceId = "";
beforeAll(async () => {
  const { data } = await admin().from("sources").insert({ slug, label: "Visits" }).select("id").single();
  sourceId = data!.id;
});
afterAll(async () => {
  await admin().from("sources").delete().eq("slug", slug);
});

const today = () => (admin().from("source_visits").select("count").eq("source_id", sourceId));

describe("source_visits", () => {
  it("the service role counts visits of an active source, one row per day", async () => {
    expect((await admin().rpc("record_source_visit", { p_slug: slug })).data).toBe(true);
    expect((await admin().rpc("record_source_visit", { p_slug: slug })).data).toBe(true);
    expect((await today()).data).toEqual([{ count: 2 }]);
    expect((await admin().rpc("record_source_visit", { p_slug: "no-such-slug" })).data).toBe(false);
  });

  for (const actor of ["anon", "user_main", "admin"] as const) {
    it(`${actor} cannot call record_source_visit or touch the table`, async () => {
      const db = await as(actor);
      expect((await db.rpc("record_source_visit", { p_slug: slug })).error).not.toBeNull();
      expect((await db.from("source_visits").select("count")).error?.code).toBe("42501");
      expect((await db.from("source_visits").insert({ source_id: sourceId, day: "2026-01-01", count: 99 })).error).not.toBeNull();
    });
  }

  it("an inactive source is not counted", async () => {
    await admin().from("sources").update({ active: false }).eq("id", sourceId);
    expect((await admin().rpc("record_source_visit", { p_slug: slug })).data).toBe(false);
    expect((await today()).data).toEqual([{ count: 2 }]);
  });
});
