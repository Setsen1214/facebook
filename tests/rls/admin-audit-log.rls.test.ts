import { beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as } from "./harness/as";
import { ensureAllUsers, type Persona } from "./harness/users";

// admin_audit_log + write_audit (spec data 3 and 10.5, AC-M1-18).
const ids = {} as Record<Persona, string>;
let auditId = "";

beforeAll(async () => {
  for (const u of await ensureAllUsers()) ids[u.persona] = u.id;
  const { data, error } = await (await as("moderator")).rpc("write_audit", {
    p_action: "rls_test",
    p_target_type: "profile",
    p_target_id: ids.user_main,
    p_details: { note: "harness" },
  });
  expect(error).toBeNull();
  auditId = data as string;
});

describe("write_audit", () => {
  it("staff write rows with their own actor id, even if they pass another", async () => {
    const { data, error } = await (await as("admin")).rpc("write_audit", {
      p_action: "rls_test",
      p_target_type: "profile",
      p_actor: ids.user_main,
    });
    expect(error).toBeNull();
    const row = await admin().from("admin_audit_log").select("actor_id").eq("id", data as string).single();
    expect(row.data?.actor_id).toBe(ids.admin);
  });

  it("a normal user cannot write audit rows", async () => {
    const { error } = await (await as("user_main")).rpc("write_audit", { p_action: "x_y", p_target_type: "profile" });
    expect(error?.code).toBe("42501");
  });

  it("anon cannot call it", async () => {
    const { error } = await (await as("anon")).rpc("write_audit", { p_action: "x_y", p_target_type: "profile" });
    expect(error).not.toBeNull();
  });

  it("rejects PII keys in details", async () => {
    const { error } = await (await as("admin")).rpc("write_audit", {
      p_action: "rls_test",
      p_target_type: "profile",
      p_details: { email: "a@b.c" },
    });
    expect(error?.code).toBe("23514");
  });
});

describe("admin_audit_log access", () => {
  it("admin reads rows; moderator and users read none; anon denied", async () => {
    const adminRead = await (await as("admin")).from("admin_audit_log").select("id").eq("id", auditId);
    expect(adminRead.data).toEqual([{ id: auditId }]);
    for (const actor of ["moderator", "user_main"] as const) {
      const { data } = await (await as(actor)).from("admin_audit_log").select("id");
      expect(data).toEqual([]);
    }
    const anonRead = await (await as("anon")).from("admin_audit_log").select("id");
    expect(anonRead.error?.code).toBe("42501");
  });

  it("no client role can insert, update or delete", async () => {
    for (const actor of ["user_main", "moderator", "admin"] as const) {
      const db = await as(actor);
      const ins = await db.from("admin_audit_log").insert({ action: "x_y", target_type: "profile" });
      expect(ins.error?.code).toBe("42501");
      const upd = await db.from("admin_audit_log").update({ action: "x_z" }).eq("id", auditId);
      expect(upd.error?.code).toBe("42501");
      const del = await db.from("admin_audit_log").delete().eq("id", auditId);
      expect(del.error?.code).toBe("42501");
    }
  });

  it("even the service role cannot update or delete a recent row", async () => {
    const upd = await admin().from("admin_audit_log").update({ action: "x_z" }).eq("id", auditId);
    expect(upd.error?.message).toContain("append-only");
    const del = await admin().from("admin_audit_log").delete().eq("id", auditId);
    expect(del.error?.message).toContain("append-only");
  });
});
