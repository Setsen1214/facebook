import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as, asAal1, claims, tokenFor } from "./harness/as";
import { ensureAllUsers, type Persona } from "./harness/users";

// Orchestrator decision 1: staff powers in the DB require an aal2 JWT. Staff signed in
// with only a password (aal1) are treated like normal users; the service role is unaffected.
const ids = {} as Record<Persona, string>;

beforeAll(async () => {
  for (const u of await ensureAllUsers()) ids[u.persona] = u.id;
});

describe("staff at aal2 (harness default)", () => {
  it("staff tokens carry aal2", async () => {
    expect(claims(await tokenFor("admin")).aal).toBe("aal2");
    expect(claims(await tokenFor("moderator")).aal).toBe("aal2");
  });

  it("admin at aal2 holds the admin role", async () => {
    expect((await (await as("admin")).rpc("has_role", { r: "admin" })).data).toBe(true);
  });
});

describe("staff at aal1 are denied", () => {
  for (const persona of ["admin", "moderator"] as const) {
    it(`${persona} at aal1: has_role and is_staff are false, user role stays true`, async () => {
      const db = await asAal1(persona);
      expect((await db.rpc("has_role", { r: "moderator" })).data).toBe(false);
      expect((await db.rpc("has_role", { r: "admin" })).data).toBe(false);
      expect((await db.rpc("has_role", { r: "user" })).data).toBe(true);
      expect((await db.rpc("is_staff")).data).toBe(false);
    });

    it(`${persona} at aal1 cannot write audit rows`, async () => {
      const db = await asAal1(persona);
      const { error } = await db.rpc("write_audit", { p_action: "rls_aal1", p_target_type: "profile" });
      expect(error?.code).toBe("42501");
    });
  }

  it("admin at aal1 cannot read the audit log, teen profiles or other users' sanctions", async () => {
    const db = await asAal1("admin");
    expect((await db.from("admin_audit_log").select("id").limit(1)).data ?? []).toHaveLength(0);
    const teen = await db.from("profiles").select("id").eq("id", ids.teen);
    expect(teen.data ?? []).toHaveLength(0);
    const roles = await db.from("user_roles").select("user_id").neq("user_id", ids.admin);
    expect(roles.data ?? []).toHaveLength(0);
  });

  it("admin at aal1 cannot create a source", async () => {
    const db = await asAal1("admin");
    const slug = `aal1-${randomUUID().slice(0, 8)}`;
    const { error } = await db.from("sources").insert({ slug, label: "AAL1" });
    expect(error).not.toBeNull();
    const { data } = await admin().from("sources").select("id").eq("slug", slug);
    expect(data ?? []).toHaveLength(0);
  });
});

describe("service role is unaffected", () => {
  it("writes audit rows with an explicit actor", async () => {
    const { data, error } = await admin().rpc("write_audit", {
      p_action: "rls_service",
      p_target_type: "profile",
      p_actor: ids.admin,
    });
    expect(error).toBeNull();
    expect(typeof data).toBe("string");
  });
});
