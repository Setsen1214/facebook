import { beforeAll, describe, expect, it } from "vitest";
import { sql } from "./harness/admin";
import { as } from "./harness/as";
import { ensureAllUsers, type Persona } from "./harness/users";

// verifications + verified_public (spec data 3, AC-M1-40, AC-M1-41, AC-X-01).
const ids = {} as Record<Persona, string>;

beforeAll(async () => {
  for (const u of await ensureAllUsers()) ids[u.persona] = u.id;
});

describe("verifications", () => {
  it("keeps only state columns: no image path or register number (AC-M1-41)", async () => {
    const cols = await sql<{ column_name: string }>(
      "select column_name from information_schema.columns where table_schema='public' and table_name='verifications'",
    );
    expect(cols.map((c) => c.column_name).sort()).toEqual(
      ["created_at", "locked", "method", "reason", "rejection_count", "reviewer_id", "updated_at", "user_id", "verified", "verified_at"],
    );
  });

  it("the owner reads their own row; other users read none", async () => {
    const own = await (await as("user_main_verified")).from("verifications").select("user_id, verified");
    expect(own.data).toEqual([{ user_id: ids.user_main_verified, verified: true }]);
    for (const actor of ["user_main", "teen", "parent"] as const) {
      const { data } = await (await as(actor)).from("verifications").select("user_id").eq("user_id", ids.user_main_verified);
      expect(data ?? []).toHaveLength(0);
    }
  });

  it("staff read every row; anon reads nothing", async () => {
    for (const actor of ["moderator", "admin"] as const) {
      const { data } = await (await as(actor)).from("verifications").select("user_id").eq("user_id", ids.user_main_verified);
      expect(data).toHaveLength(1);
    }
    expect((await (await as("anon")).from("verifications").select("user_id")).error).not.toBeNull();
  });

  it("no client can write, staff included", async () => {
    for (const actor of ["user_main", "moderator", "admin"] as const) {
      const db = await as(actor);
      expect((await db.from("verifications").insert({ user_id: ids[actor], verified: true })).error).not.toBeNull();
      const upd = await db.from("verifications").update({ locked: true }).eq("user_id", ids.user_main_verified).select("user_id");
      expect(upd.error !== null || (upd.data ?? []).length === 0).toBe(true);
    }
  });

  it("verified_public lists verified users to signed-in users only, without reasons", async () => {
    const { data } = await (await as("user_main")).from("verified_public").select("*").eq("user_id", ids.user_main_verified);
    expect(data).toEqual([{ user_id: ids.user_main_verified }]);
    const none = await (await as("user_main")).from("verified_public").select("user_id").eq("user_id", ids.user_main);
    expect(none.data).toHaveLength(0);
    expect((await (await as("anon")).from("verified_public").select("user_id")).error).not.toBeNull();
  });

  it("is_verified matches the row", async () => {
    const db = await as("user_main");
    expect((await db.rpc("is_verified", { uid: ids.user_main_verified })).data).toBe(true);
    expect((await db.rpc("is_verified", { uid: ids.user_main })).data).toBe(false);
  });
});
