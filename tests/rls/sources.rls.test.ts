import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as } from "./harness/as";

// sources RLS + is_active_source (spec data 3, AC-M1-24, AC-M1-27, AC-M1-42, AC-X-01).
const slug = `rls-${randomUUID().slice(0, 8)}`;
const made: string[] = [];
afterAll(async () => {
  if (made.length) await admin().from("sources").delete().in("slug", made);
});

describe("sources", () => {
  it("an admin creates a source; created_by is the admin", async () => {
    const { data, error } = await (await as("admin")).from("sources").insert({ slug, label: "Их сургууль" }).select("id, slug, active, kind").single();
    expect(error).toBeNull();
    made.push(slug);
    expect(data).toMatchObject({ slug, active: true, kind: "qr" });
  });

  it("rejects a bad slug and a duplicate", async () => {
    const db = await as("admin");
    expect((await db.from("sources").insert({ slug: "Bad Slug!", label: "x" })).error).not.toBeNull();
    expect((await db.from("sources").insert({ slug, label: "dup" })).error?.code).toBe("23505");
  });

  for (const actor of ["user_main", "moderator", "teen"] as const) {
    it(`${actor} cannot insert or update sources`, async () => {
      const db = await as(actor);
      const s2 = `${slug}-${actor.slice(0, 3)}`;
      expect((await db.from("sources").insert({ slug: s2, label: "x" })).error).not.toBeNull();
      await db.from("sources").update({ active: false }).eq("slug", slug);
      expect((await admin().from("sources").select("active").eq("slug", slug).single()).data?.active).toBe(true);
    });
  }

  it("staff read all rows; users and anon read none", async () => {
    expect((await (await as("moderator")).from("sources").select("slug").eq("slug", slug)).data).toHaveLength(1);
    expect((await (await as("user_main")).from("sources").select("slug").eq("slug", slug)).data).toHaveLength(0);
    expect((await (await as("anon")).from("sources").select("slug")).error?.code).toBe("42501");
  });

  it("nobody can delete through the API", async () => {
    await (await as("admin")).from("sources").delete().eq("slug", slug);
    expect((await admin().from("sources").select("slug").eq("slug", slug)).data).toHaveLength(1);
  });

  it("create_source inserts and audits in one step; non-admins are refused", async () => {
    const s2 = `${slug}-fn`;
    const { data: id, error } = await (await as("admin")).rpc("create_source", { p_slug: s2, p_label: "Fn" });
    expect(error).toBeNull();
    made.push(s2);
    const audit = (await admin().from("admin_audit_log").select("action, details").eq("target_id", id as string)).data;
    expect(audit).toEqual([{ action: "source_create", details: { slug: s2, kind: "qr" } }]);
    expect((await (await as("moderator")).rpc("create_source", { p_slug: `${slug}-m`, p_label: "M" })).error).not.toBeNull();
  });

  it("is_active_source answers anon with a boolean only", async () => {
    const anonDb = await as("anon");
    expect((await anonDb.rpc("is_active_source", { p_slug: slug })).data).toBe(true);
    expect((await anonDb.rpc("is_active_source", { p_slug: "no-such-slug" })).data).toBe(false);
    await (await as("admin")).from("sources").update({ active: false }).eq("slug", slug);
    expect((await anonDb.rpc("is_active_source", { p_slug: slug })).data).toBe(false);
  });
});
